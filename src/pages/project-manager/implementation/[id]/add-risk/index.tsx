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
import projectService, { type Project } from "@/api/services/projectService";
import { useImplementationBasePath } from "@/hooks/use-implementation-base-path";
import implementationService from "@/api/services/implementationService";
import riskService from "@/api/services/riskService";

interface RiskIssueForm {
	title: string;
	type: "risk" | "issue";
	description: string;
	priority: "low" | "medium" | "high" | "critical" | "urgent";
	status: string;
	mitigation: string;
	projectId: number | null;
}

function resolveProjectDbId(projectData?: Project | null) {
	if (!projectData) return null;
	if (projectData.dbId) return projectData.dbId;
	const parsed = parseInt(String(projectData.id || ""), 10);
	return Number.isNaN(parsed) ? null : parsed;
}

export default function AddRiskPage() {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const basePath = useImplementationBasePath();
	const [project, setProject] = useState<Project | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [isSubmitting, setIsSubmitting] = useState(false);

	const [formData, setFormData] = useState<RiskIssueForm>({
		title: "",
		type: "risk",
		description: "",
		priority: "medium",
		status: "identified",
		mitigation: "",
		projectId: null,
	});

	useEffect(() => {
		if (id) {
			loadProject();
		}
	}, [id]);

	useEffect(() => {
		setFormData((prev) => ({
			...prev,
			status: prev.type === "risk" ? "identified" : "open",
		}));
	}, [formData.type]);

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
						projectId: resolveProjectDbId(projectData),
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

		if (!formData.title || !formData.description) {
			toast.error("Title and description are required");
			return;
		}

		if (!formData.projectId) {
			toast.error("Project is required to record a risk or issue");
			return;
		}

		try {
			setIsSubmitting(true);
			const today = new Date().toISOString().split("T")[0];

			if (formData.type === "risk") {
				const response = await riskService.createRisk({
					projectId: formData.projectId,
					title: formData.title.trim(),
					description: formData.description.trim(),
					priority: formData.priority === "critical" ? "urgent" : formData.priority,
					severity: formData.priority === "urgent" ? "critical" : formData.priority,
					status: formData.status as any,
					mitigationStrategy: formData.mitigation.trim() || null,
					identifiedDate: today,
				});
				if (!response.success) {
					toast.error(response.message || "Failed to record risk");
					return;
				}
			} else {
				const response = await riskService.createIssue({
					projectId: formData.projectId,
					title: formData.title.trim(),
					description: formData.description.trim(),
					priority: formData.priority === "critical" ? "urgent" : formData.priority,
					severity: formData.priority === "urgent" ? "critical" : formData.priority,
					status: formData.status as any,
					resolution: formData.mitigation.trim() || null,
					reportDate: today,
				});
				if (!response.success) {
					toast.error(response.message || "Failed to record issue");
					return;
				}
			}

			toast.success(`${formData.type === "risk" ? "Risk" : "Issue"} recorded successfully`);
			window.dispatchEvent(new Event("riskCreated"));
			navigate(`${basePath}/${id}?tab=risks`);
		} catch (error: any) {
			console.error("Error recording risk/issue:", error);
			toast.error(error.message || "Failed to record risk/issue");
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
		<div className="container mx-auto py-6 max-w-2xl">
			<div className="mb-6">
				<Button variant="ghost" onClick={() => navigate(`${basePath}/${id}?tab=risks`)}>
					<Icon icon="solar:arrow-left-bold-duotone" size={16} className="mr-2" />
					Back to Implementation
				</Button>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>Add Risk or Issue</CardTitle>
					<CardDescription>Record a project risk or issue for {project?.name || "this implementation"}</CardDescription>
				</CardHeader>
				<CardContent>
					<form onSubmit={handleSubmit} className="space-y-4">
						<div className="space-y-2">
							<Label>Type</Label>
							<Select
								value={formData.type}
								onValueChange={(value: "risk" | "issue") => setFormData({ ...formData, type: value })}
							>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="risk">Risk</SelectItem>
									<SelectItem value="issue">Issue</SelectItem>
								</SelectContent>
							</Select>
						</div>

						<div className="space-y-2">
							<Label htmlFor="title">Title</Label>
							<Input
								id="title"
								value={formData.title}
								onChange={(e) => setFormData({ ...formData, title: e.target.value })}
								required
							/>
						</div>

						<div className="space-y-2">
							<Label htmlFor="description">Description</Label>
							<Textarea
								id="description"
								value={formData.description}
								onChange={(e) => setFormData({ ...formData, description: e.target.value })}
								rows={4}
								required
							/>
						</div>

						<div className="grid gap-4 md:grid-cols-2">
							<div className="space-y-2">
								<Label>Priority</Label>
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
										<SelectItem value="critical">Critical</SelectItem>
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-2">
								<Label>Status</Label>
								<Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
									<SelectTrigger>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{formData.type === "risk" ? (
											<>
												<SelectItem value="identified">Identified</SelectItem>
												<SelectItem value="assessed">Assessed</SelectItem>
												<SelectItem value="mitigated">Mitigated</SelectItem>
												<SelectItem value="monitored">Monitored</SelectItem>
												<SelectItem value="closed">Closed</SelectItem>
											</>
										) : (
											<>
												<SelectItem value="open">Open</SelectItem>
												<SelectItem value="in_progress">In Progress</SelectItem>
												<SelectItem value="resolved">Resolved</SelectItem>
												<SelectItem value="closed">Closed</SelectItem>
											</>
										)}
									</SelectContent>
								</Select>
							</div>
						</div>

						<div className="space-y-2">
							<Label htmlFor="mitigation">{formData.type === "risk" ? "Mitigation Strategy" : "Resolution Plan"}</Label>
							<Textarea
								id="mitigation"
								value={formData.mitigation}
								onChange={(e) => setFormData({ ...formData, mitigation: e.target.value })}
								rows={3}
							/>
						</div>

						<div className="flex gap-3 pt-2">
							<Button type="submit" disabled={isSubmitting}>
								{isSubmitting ? "Saving..." : "Save"}
							</Button>
							<Button type="button" variant="outline" onClick={() => navigate(`${basePath}/${id}?tab=risks`)}>
								Cancel
							</Button>
						</div>
					</form>
				</CardContent>
			</Card>
		</div>
	);
}
