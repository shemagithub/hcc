import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Button } from "@/ui/button";
import { Icon } from "@/components/icon";
import { Text, Title } from "@/ui/typography";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { Badge } from "@/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/ui/dialog";
import { Label } from "@/ui/label";
import { Input } from "@/ui/input";
import { Textarea } from "@/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import deliverableService, { type Deliverable, type CreateDeliverableRequest } from "@/api/services/deliverableService";
import projectService, { type Project } from "@/api/services/projectService";
import { useStaffInfo } from "@/store/staffStore";
import { useControlPanelContext } from "@/hooks/use-control-panel-context";
import { format } from "date-fns";

export default function EmployeeDeliverablesPage() {
	const staffInfo = useStaffInfo();
	const controlPanel = useControlPanelContext();
	const isViewerPortal =
		controlPanel === "viewer" || (staffInfo?.controlPanel || "").toLowerCase().replace(/_/g, "-") === "viewer";
	const [deliverables, setDeliverables] = useState<Deliverable[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [showSubmitDialog, setShowSubmitDialog] = useState(false);
	const [projects, setProjects] = useState<Project[]>([]);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [formData, setFormData] = useState<CreateDeliverableRequest & { file: File | null }>({
		projectId: null,
		type: "",
		category: "Document",
		title: "",
		description: "",
		submissionDate: new Date().toISOString().split("T")[0],
		status: "pending_review",
		fileData: null,
		fileName: null,
		fileType: null,
		fileSize: null,
		file: null,
	});

	useEffect(() => {
		loadDeliverables();
		loadProjects();
	}, []);

	const loadDeliverables = async () => {
		try {
			setIsLoading(true);
			const response = await deliverableService.getDeliverables({
				limit: 1000,
			});
			if (response.success) {
				// Filter deliverables submitted by current user
				const userDeliverables = (response.data || []).filter((d) => d.submittedBy === staffInfo?.id);
				setDeliverables(userDeliverables);
			}
		} catch (error: any) {
			console.error("Error loading deliverables:", error);
			toast.error(error.message || "Failed to load deliverables");
		} finally {
			setIsLoading(false);
		}
	};

	const loadProjects = async () => {
		try {
			const response = await projectService.getProjects({ limit: 1000 });
			if (response && typeof response === "object") {
				if ("success" in response && (response as any).success) {
					const backendResponse = response as any;
					const projectData = backendResponse.data;
					if (Array.isArray(projectData)) {
						setProjects(projectData);
					}
				} else if (Array.isArray(response)) {
					setProjects(response);
				}
			}
		} catch (error: any) {
			console.error("Error loading projects:", error);
		}
	};

	const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (file) {
			// Check file size (max 200MB)
			if (file.size > 200 * 1024 * 1024) {
				toast.error("File size must be less than 200MB");
				return;
			}

			const reader = new FileReader();
			reader.onloadend = () => {
				const base64String = reader.result as string;
				// Remove data URL prefix if present
				const base64Data = base64String.includes(",") ? base64String.split(",")[1] : base64String;

				setFormData({
					...formData,
					file,
					fileData: base64Data,
					fileName: file.name,
					fileType: file.type,
					fileSize: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
				});
			};
			reader.onerror = () => {
				toast.error("Failed to read file");
			};
			reader.readAsDataURL(file);
		}
	};

	const handleSubmit = async () => {
		if (!formData.title || !formData.type || !formData.submissionDate) {
			toast.error("Please fill in all required fields");
			return;
		}

		if (!formData.file && !formData.fileData) {
			toast.error("Please upload a file");
			return;
		}

		try {
			setIsSubmitting(true);
			const submitData: CreateDeliverableRequest = {
				projectId: formData.projectId || null,
				type: formData.type,
				category: formData.category || "Document",
				title: formData.title,
				description: formData.description || null,
				submissionDate: formData.submissionDate,
				status: "pending_review",
				fileData: formData.fileData || null,
				fileName: formData.fileName || null,
				fileType: formData.fileType || null,
				fileSize: formData.fileSize || null,
			};

			const response = await deliverableService.createDeliverable(submitData);

			if (response.success) {
				toast.success("Deliverable submitted successfully");
				setShowSubmitDialog(false);
				setFormData({
					projectId: null,
					type: "",
					category: "Document",
					title: "",
					description: "",
					submissionDate: new Date().toISOString().split("T")[0],
					status: "pending_review",
					fileData: null,
					fileName: null,
					fileType: null,
					fileSize: null,
					file: null,
				});
				loadDeliverables();
			} else {
				toast.error(response.message || "Failed to submit deliverable");
			}
		} catch (error: any) {
			console.error("Error submitting deliverable:", error);
			toast.error(error.message || "Failed to submit deliverable");
		} finally {
			setIsSubmitting(false);
		}
	};

	const getStatusColor = (status: string) => {
		switch (status) {
			case "approved":
				return "bg-green-100 text-green-800";
			case "rejected":
				return "bg-red-100 text-red-800";
			case "under_review":
			case "pending_review":
				return "bg-blue-100 text-blue-800";
			case "revision_requested":
				return "bg-yellow-100 text-yellow-800";
			case "draft":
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

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<div>
					<Title as="h1" className="text-3xl font-bold">
						My Deliverables
					</Title>
					<Text className="text-muted-foreground mt-1">Manage your project deliverables</Text>
				</div>
				<div className="flex items-center gap-3">
					<Button
						variant="outline"
						onClick={() => {
							const staffId = staffInfo?.id || staffInfo?.dbId;
							if (staffId) {
								window.open(`/team-skills/employees/${staffId}`, "_blank");
							}
						}}
					>
						<Icon icon="solar:diagram-bold-duotone" size={16} className="mr-2" />
						View in Team Skills
					</Button>
					{!isViewerPortal && (
						<Button onClick={() => setShowSubmitDialog(true)}>
							<Icon icon="solar:add-circle-bold-duotone" size={16} className="mr-2" />
							Submit Deliverable
						</Button>
					)}
				</div>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>My Submitted Deliverables</CardTitle>
				</CardHeader>
				<CardContent>
					{isLoading ? (
						<div className="flex items-center justify-center py-8">
							<Icon icon="solar:loading-bold-duotone" className="h-8 w-8 animate-spin" />
						</div>
					) : deliverables.length === 0 ? (
						<div className="text-center py-8">
							<Text className="text-muted-foreground">No deliverables found</Text>
						</div>
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Deliverable ID</TableHead>
									<TableHead>Title</TableHead>
									<TableHead>Project</TableHead>
									<TableHead>Category</TableHead>
									<TableHead>Submission Date</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{deliverables.map((deliverable) => (
									<TableRow key={deliverable.id || deliverable.dbId}>
										<TableCell>
											<Text className="font-mono text-sm">{deliverable.id}</Text>
										</TableCell>
										<TableCell className="font-medium">{deliverable.title}</TableCell>
										<TableCell>{deliverable.projectName || deliverable.projectCode || "N/A"}</TableCell>
										<TableCell>
											<Badge variant="secondary">{deliverable.category || "Document"}</Badge>
										</TableCell>
										<TableCell>
											{deliverable.submissionDate
												? format(new Date(deliverable.submissionDate), "MMM dd, yyyy")
												: "N/A"}
										</TableCell>
										<TableCell>
											<Badge className={getStatusColor(deliverable.status || "draft")}>
												{getStatusLabel(deliverable.status || "draft")}
											</Badge>
										</TableCell>
										<TableCell>
											{deliverable.reviewComments && (
												<Button variant="ghost" size="sm" title="View Review Comments">
													<Icon icon="solar:chat-round-bold-duotone" size={16} />
												</Button>
											)}
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</CardContent>
			</Card>

			{/* Submit Deliverable Dialog */}
			<Dialog open={showSubmitDialog} onOpenChange={setShowSubmitDialog}>
				<DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
					<DialogHeader>
						<DialogTitle className="flex items-center gap-2">
							<Icon icon="solar:add-circle-bold-duotone" size={20} />
							Submit New Deliverable
						</DialogTitle>
						<DialogDescription>Submit a new deliverable for review</DialogDescription>
					</DialogHeader>
					<div className="space-y-4 py-4">
						<div className="grid grid-cols-2 gap-4">
							<div>
								<Label htmlFor="project">Project *</Label>
								<Select
									value={formData.projectId != null ? String(formData.projectId) : "none"}
									onValueChange={(value) =>
										setFormData({
											...formData,
											projectId: value === "none" ? null : parseInt(value, 10),
										})
									}
								>
									<SelectTrigger id="project">
										<SelectValue placeholder="Select project" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="none">None</SelectItem>
										{projects
											.filter((project) => project.id)
											.map((project) => (
												<SelectItem key={project.id} value={String(project.id)}>
													{project.name || project.projectId}
												</SelectItem>
											))}
									</SelectContent>
								</Select>
							</div>
							<div>
								<Label htmlFor="category">Category *</Label>
								<Select
									value={formData.category || "Document"}
									onValueChange={(value) => setFormData({ ...formData, category: value as any })}
								>
									<SelectTrigger id="category">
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
						</div>
						<div>
							<Label htmlFor="title">Title *</Label>
							<Input
								id="title"
								value={formData.title}
								onChange={(e) => setFormData({ ...formData, title: e.target.value })}
								placeholder="Enter deliverable title"
							/>
						</div>
						<div>
							<Label htmlFor="type">Type *</Label>
							<Input
								id="type"
								value={formData.type}
								onChange={(e) => setFormData({ ...formData, type: e.target.value })}
								placeholder="e.g., Design Report, Technical Drawing, etc."
							/>
						</div>
						<div>
							<Label htmlFor="description">Description</Label>
							<Textarea
								id="description"
								value={formData.description || ""}
								onChange={(e) => setFormData({ ...formData, description: e.target.value })}
								placeholder="Enter deliverable description"
								rows={3}
							/>
						</div>
						<div>
							<Label htmlFor="submissionDate">Submission Date *</Label>
							<Input
								id="submissionDate"
								type="date"
								value={formData.submissionDate}
								onChange={(e) => setFormData({ ...formData, submissionDate: e.target.value })}
							/>
						</div>
						<div>
							<Label htmlFor="file">File * (Max 200MB)</Label>
							<Input
								id="file"
								type="file"
								onChange={handleFileChange}
								accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.dwg,.dxf,.jpg,.jpeg,.png,.zip,.rar"
							/>
							{formData.fileName && (
								<Text variant="body2" className="text-muted-foreground mt-1">
									Selected: {formData.fileName} ({formData.fileSize})
								</Text>
							)}
						</div>
					</div>
					<div className="flex justify-end gap-2">
						<Button
							variant="outline"
							onClick={() => {
								setShowSubmitDialog(false);
								setFormData({
									projectId: null,
									type: "",
									category: "Document",
									title: "",
									description: "",
									submissionDate: new Date().toISOString().split("T")[0],
									status: "pending_review",
									fileData: null,
									fileName: null,
									fileType: null,
									fileSize: null,
									file: null,
								});
							}}
							disabled={isSubmitting}
						>
							Cancel
						</Button>
						<Button
							onClick={handleSubmit}
							disabled={
								isSubmitting || !formData.title || !formData.type || !formData.submissionDate || !formData.fileData
							}
						>
							{isSubmitting ? (
								<>
									<Icon icon="solar:loading-bold-duotone" className="mr-2 h-4 w-4 animate-spin" />
									Submitting...
								</>
							) : (
								<>
									<Icon icon="solar:check-circle-bold-duotone" className="mr-2 h-4 w-4" />
									Submit Deliverable
								</>
							)}
						</Button>
					</div>
				</DialogContent>
			</Dialog>
		</div>
	);
}
