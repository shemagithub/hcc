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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/ui/dialog";
import { Label } from "@/ui/label";
import { Textarea } from "@/ui/textarea";
import { toast } from "sonner";
import deliverableService, { type Deliverable } from "@/api/services/deliverableService";
import { format } from "date-fns";
import { useConfirm } from "@/components/confirm-dialog";

export default function DeliverablesPage() {
	const navigate = useNavigate();
	const { confirm } = useConfirm();
	const location = useLocation();
	const [searchTerm, setSearchTerm] = useState("");
	const [activeTab, setActiveTab] = useState(() => {
		if (location.pathname.includes("/reports")) return "reports";
		if (location.pathname.includes("/documents")) return "documents";
		if (location.pathname.includes("/status")) return "status";
		return "all";
	});
	const [deliverables, setDeliverables] = useState<Deliverable[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [deliverableStats, setDeliverableStats] = useState({
		total: 0,
		pending: 0,
		approved: 0,
		rejected: 0,
		underReview: 0,
		revisionRequested: 0,
	});
	const [statusFilter, setStatusFilter] = useState<string>("all");
	const [categoryFilter, setCategoryFilter] = useState<string>("all");
	const [showViewDialog, setShowViewDialog] = useState<Deliverable | null>(null);
	const [showReviewDialog, setShowReviewDialog] = useState<Deliverable | null>(null);
	const [reviewForm, setReviewForm] = useState({ status: "", comments: "" });
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isDeleting, setIsDeleting] = useState(false);

	useEffect(() => {
		loadDeliverables();
	}, [activeTab, statusFilter, categoryFilter]);

	const loadDeliverables = async () => {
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

			if (categoryFilter !== "all") {
				filters.category = categoryFilter;
			}

			// Filter by category for specific tabs
			if (activeTab === "reports") {
				filters.category = "Report";
			} else if (activeTab === "documents") {
				// For documents tab, show both Drawing and Document categories
				// We'll filter in the frontend
			}

			const response = await deliverableService.getDeliverables(filters);
			if (response.success) {
				setDeliverables(response.data || []);
				if (response.stats) {
					setDeliverableStats(response.stats);
				}
			}
		} catch (error: any) {
			console.error("Error loading deliverables:", error);
			toast.error(error.message || "Failed to load deliverables");
		} finally {
			setIsLoading(false);
		}
	};

	const handleReview = async (deliverable: Deliverable) => {
		if (!reviewForm.status) {
			toast.error("Please select a review status");
			return;
		}

		try {
			setIsSubmitting(true);
			const updateData: any = {
				status: reviewForm.status,
			};

			if (reviewForm.comments) {
				updateData.reviewComments = reviewForm.comments;
				updateData.reviewDate = new Date().toISOString().split("T")[0];
			}

			if (reviewForm.status === "approved") {
				updateData.approvalDate = new Date().toISOString().split("T")[0];
			}

			const response = await deliverableService.updateDeliverable(deliverable.dbId || deliverable.id!, updateData);

			if (response.success) {
				toast.success("Deliverable reviewed successfully");
				setShowReviewDialog(null);
				setReviewForm({ status: "", comments: "" });
				loadDeliverables();
			} else {
				toast.error(response.message || "Failed to review deliverable");
			}
		} catch (error: any) {
			console.error("Error reviewing deliverable:", error);
			toast.error(error.message || "Failed to review deliverable");
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleDownload = (deliverable: Deliverable) => {
		if (deliverable.fileData) {
			// Create a blob from base64 data
			const byteCharacters = atob(deliverable.fileData);
			const byteNumbers = new Array(byteCharacters.length);
			for (let i = 0; i < byteCharacters.length; i++) {
				byteNumbers[i] = byteCharacters.charCodeAt(i);
			}
			const byteArray = new Uint8Array(byteNumbers);
			const blob = new Blob([byteArray], { type: deliverable.fileType || "application/octet-stream" });

			// Create download link
			const url = window.URL.createObjectURL(blob);
			const link = document.createElement("a");
			link.href = url;
			link.download = deliverable.fileName || deliverable.title || "deliverable";
			document.body.appendChild(link);
			link.click();
			document.body.removeChild(link);
			window.URL.revokeObjectURL(url);
		} else {
			toast.error("File not available for download");
		}
	};

	const handleUpdateDeliverable = (deliverable: Deliverable) => {
		navigate(`/project-manager/deliverables/${deliverable.id || deliverable.dbId}?tab=edit`);
	};

	const handleDeleteDeliverable = async (deliverable: Deliverable) => {
		if (!(await confirm(`Are you sure you want to delete "${deliverable.title}"? This action cannot be undone.`))) {
			return;
		}

		try {
			setIsDeleting(true);
			const deliverableId = deliverable.id || deliverable.dbId;
			if (deliverableId) {
				await deliverableService.deleteDeliverable(deliverableId);
				toast.success("Deliverable deleted successfully");
				loadDeliverables();
			}
		} catch (error: any) {
			console.error("Error deleting deliverable:", error);
			toast.error(error.message || "Failed to delete deliverable");
		} finally {
			setIsDeleting(false);
		}
	};

	const filteredDeliverables = useMemo(() => {
		let filtered = deliverables;

		// Filter by search term
		if (searchTerm) {
			filtered = filtered.filter(
				(d) =>
					d.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
					(d.type || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
					(d.projectName || "").toLowerCase().includes(searchTerm.toLowerCase()),
			);
		}

		// Filter by category for documents tab
		if (activeTab === "documents") {
			filtered = filtered.filter((d) => d.category === "Drawing" || d.category === "Document");
		}

		return filtered;
	}, [deliverables, searchTerm, activeTab]);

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

	const getCategoryLabel = (category: string) => {
		return category || "Document";
	};

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<div>
					<Title as="h1" className="text-3xl font-bold">
						Deliverables Management
					</Title>
					<Text className="text-muted-foreground mt-1">
						Manage reports, drawings, technical documents, and submission status
					</Text>
				</div>
				<Button onClick={() => navigate("/project-manager/dashboard")}>
					<Icon icon="solar:arrow-left-bold-duotone" size={16} className="mr-2" />
					Back to Dashboard
				</Button>
			</div>

			{/* Summary Cards */}
			<div className="grid grid-cols-1 md:grid-cols-4 gap-4">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Deliverables</CardTitle>
						<Icon icon="solar:document-text-bold-duotone" size={20} className="text-blue-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-blue-600">{deliverableStats.total}</div>
						<Text variant="body2" className="text-muted-foreground">
							All deliverables
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Pending Review</CardTitle>
						<Icon icon="solar:clock-circle-bold-duotone" size={20} className="text-orange-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-orange-600">
							{deliverableStats.pending + deliverableStats.underReview}
						</div>
						<Text variant="body2" className="text-muted-foreground">
							Awaiting review
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Approved</CardTitle>
						<Icon icon="solar:check-circle-bold-duotone" size={20} className="text-green-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-green-600">{deliverableStats.approved}</div>
						<Text variant="body2" className="text-muted-foreground">
							Completed
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Rejected</CardTitle>
						<Icon icon="solar:close-circle-bold-duotone" size={20} className="text-red-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-red-600">{deliverableStats.rejected}</div>
						<Text variant="body2" className="text-muted-foreground">
							Needs revision
						</Text>
					</CardContent>
				</Card>
			</div>

			<Card>
				<CardHeader>
					<div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
						<CardTitle>Deliverables</CardTitle>
						<div className="flex flex-col md:flex-row gap-2 w-full md:w-auto">
							<Input
								placeholder="Search deliverables..."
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
									<SelectItem value="draft">Draft</SelectItem>
									<SelectItem value="pending_review">Pending Review</SelectItem>
									<SelectItem value="under_review">Under Review</SelectItem>
									<SelectItem value="approved">Approved</SelectItem>
									<SelectItem value="rejected">Rejected</SelectItem>
									<SelectItem value="revision_requested">Revision Requested</SelectItem>
								</SelectContent>
							</Select>
							<Select value={categoryFilter} onValueChange={setCategoryFilter}>
								<SelectTrigger className="w-full md:w-32">
									<SelectValue placeholder="Category" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="all">All Categories</SelectItem>
									<SelectItem value="Report">Report</SelectItem>
									<SelectItem value="Drawing">Drawing</SelectItem>
									<SelectItem value="Document">Document</SelectItem>
									<SelectItem value="Specification">Specification</SelectItem>
									<SelectItem value="Other">Other</SelectItem>
								</SelectContent>
							</Select>
						</div>
					</div>
				</CardHeader>
				<CardContent>
					<Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
						<TabsList className="grid w-full grid-cols-4">
							<TabsTrigger value="all">All Deliverables ({deliverableStats.total})</TabsTrigger>
							<TabsTrigger value="reports">
								Reports ({deliverables.filter((d) => d.category === "Report").length})
							</TabsTrigger>
							<TabsTrigger value="documents">
								Drawings & Documents (
								{deliverables.filter((d) => d.category === "Drawing" || d.category === "Document").length})
							</TabsTrigger>
							<TabsTrigger value="status">Submission Status</TabsTrigger>
						</TabsList>

						<TabsContent value={activeTab} className="mt-4">
							{isLoading ? (
								<div className="flex items-center justify-center py-8">
									<Icon icon="solar:loading-bold-duotone" className="h-8 w-8 animate-spin" />
								</div>
							) : filteredDeliverables.length === 0 ? (
								<div className="text-center py-8">
									<Text className="text-muted-foreground">No deliverables found</Text>
								</div>
							) : (
								<div className="overflow-x-auto">
									<Table>
										<TableHeader>
											<TableRow>
												<TableHead>Deliverable ID</TableHead>
												<TableHead>Project</TableHead>
												<TableHead>Type</TableHead>
												<TableHead>Category</TableHead>
												<TableHead>Submitted By</TableHead>
												<TableHead>Date</TableHead>
												<TableHead>File Size</TableHead>
												<TableHead>Status</TableHead>
												<TableHead>Actions</TableHead>
											</TableRow>
										</TableHeader>
										<TableBody>
											{filteredDeliverables.map((deliverable) => (
												<TableRow key={deliverable.id || deliverable.dbId}>
													<TableCell>
														<Text className="font-mono text-sm">{deliverable.id}</Text>
													</TableCell>
													<TableCell className="font-medium">
														{deliverable.projectName || deliverable.projectCode || "N/A"}
													</TableCell>
													<TableCell>
														<div>
															<Text className="font-semibold">{deliverable.title}</Text>
															{deliverable.type && (
																<Text variant="body2" className="text-muted-foreground">
																	{deliverable.type}
																</Text>
															)}
														</div>
													</TableCell>
													<TableCell>
														<Badge variant="secondary">{getCategoryLabel(deliverable.category || "Document")}</Badge>
													</TableCell>
													<TableCell>
														<Text>{deliverable.submittedByName || "N/A"}</Text>
													</TableCell>
													<TableCell>
														{deliverable.submissionDate
															? format(new Date(deliverable.submissionDate), "MMM dd, yyyy")
															: "N/A"}
													</TableCell>
													<TableCell>
														<Text>{deliverable.fileSize || "N/A"}</Text>
													</TableCell>
													<TableCell>
														<Badge className={getStatusColor(deliverable.status || "draft")}>
															{getStatusLabel(deliverable.status || "draft")}
														</Badge>
													</TableCell>
													<TableCell>
														<div className="flex items-center gap-2">
															<Button
																variant="ghost"
																size="sm"
																onClick={() => setShowViewDialog(deliverable)}
																title="View Details"
															>
																<Icon icon="solar:eye-bold-duotone" size={16} />
															</Button>
															<Button
																variant="ghost"
																size="sm"
																onClick={() => handleUpdateDeliverable(deliverable)}
																title="Update"
															>
																<Icon icon="solar:pen-bold-duotone" size={16} />
															</Button>
															{deliverable.fileData && (
																<Button
																	variant="ghost"
																	size="sm"
																	onClick={() => handleDownload(deliverable)}
																	title="Download"
																>
																	<Icon icon="solar:download-bold-duotone" size={16} />
																</Button>
															)}
															{(deliverable.status === "pending_review" || deliverable.status === "under_review") && (
																<Button
																	variant="ghost"
																	size="sm"
																	onClick={() => {
																		setShowReviewDialog(deliverable);
																		setReviewForm({ status: "", comments: "" });
																	}}
																	title="Review"
																>
																	<Icon icon="solar:check-read-bold-duotone" size={16} />
																</Button>
															)}
															<Button
																variant="ghost"
																size="sm"
																onClick={() => handleDeleteDeliverable(deliverable)}
																title="Delete"
																className="text-destructive hover:text-destructive"
																disabled={isDeleting}
															>
																<Icon
																	icon={
																		isDeleting ? "solar:refresh-bold-duotone" : "solar:trash-bin-trash-bold-duotone"
																	}
																	size={16}
																	className={isDeleting ? "animate-spin" : ""}
																/>
															</Button>
														</div>
													</TableCell>
												</TableRow>
											))}
										</TableBody>
									</Table>
								</div>
							)}
						</TabsContent>
					</Tabs>
				</CardContent>
			</Card>

			{/* View Deliverable Dialog */}
			<Dialog
				open={showViewDialog !== null}
				onOpenChange={(open) => {
					if (!open) setShowViewDialog(null);
				}}
			>
				<DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
					<DialogHeader>
						<DialogTitle className="flex items-center gap-2">
							<Icon icon="solar:document-text-bold-duotone" size={20} />
							Deliverable Details
						</DialogTitle>
						<DialogDescription>View deliverable information and details</DialogDescription>
					</DialogHeader>
					{showViewDialog && (
						<div className="space-y-4 py-4">
							<div className="grid grid-cols-2 gap-4">
								<div>
									<Label>Deliverable ID</Label>
									<Text className="font-mono">{showViewDialog.id}</Text>
								</div>
								<div>
									<Label>Status</Label>
									<Badge className={getStatusColor(showViewDialog.status || "draft")}>
										{getStatusLabel(showViewDialog.status || "draft")}
									</Badge>
								</div>
								<div>
									<Label>Project</Label>
									<Text>{showViewDialog.projectName || showViewDialog.projectCode || "N/A"}</Text>
								</div>
								<div>
									<Label>Category</Label>
									<Text>{getCategoryLabel(showViewDialog.category || "Document")}</Text>
								</div>
								<div>
									<Label>Type</Label>
									<Text>{showViewDialog.type || "N/A"}</Text>
								</div>
								<div>
									<Label>Version</Label>
									<Text>{showViewDialog.version || "1.0"}</Text>
								</div>
								<div>
									<Label>Submitted By</Label>
									<Text>{showViewDialog.submittedByName || "N/A"}</Text>
								</div>
								<div>
									<Label>Submission Date</Label>
									<Text>
										{showViewDialog.submissionDate
											? format(new Date(showViewDialog.submissionDate), "MMM dd, yyyy")
											: "N/A"}
									</Text>
								</div>
								{showViewDialog.reviewedByName && (
									<div>
										<Label>Reviewed By</Label>
										<Text>{showViewDialog.reviewedByName}</Text>
									</div>
								)}
								{showViewDialog.reviewDate && (
									<div>
										<Label>Review Date</Label>
										<Text>{format(new Date(showViewDialog.reviewDate), "MMM dd, yyyy")}</Text>
									</div>
								)}
							</div>
							<div>
								<Label>Title</Label>
								<Text className="font-semibold">{showViewDialog.title}</Text>
							</div>
							{showViewDialog.description && (
								<div>
									<Label>Description</Label>
									<Text>{showViewDialog.description}</Text>
								</div>
							)}
							{showViewDialog.reviewComments && (
								<div>
									<Label>Review Comments</Label>
									<Text>{showViewDialog.reviewComments}</Text>
								</div>
							)}
							{showViewDialog.fileData && (
								<div>
									<Button onClick={() => handleDownload(showViewDialog!)}>
										<Icon icon="solar:download-bold-duotone" size={16} className="mr-2" />
										Download File ({showViewDialog.fileSize || "N/A"})
									</Button>
								</div>
							)}
						</div>
					)}
				</DialogContent>
			</Dialog>

			{/* Review Deliverable Dialog */}
			<Dialog
				open={showReviewDialog !== null}
				onOpenChange={(open) => {
					if (!open) {
						setShowReviewDialog(null);
						setReviewForm({ status: "", comments: "" });
					}
				}}
			>
				<DialogContent className="max-w-md">
					<DialogHeader>
						<DialogTitle className="flex items-center gap-2">
							<Icon icon="solar:check-read-bold-duotone" size={20} />
							Review Deliverable
						</DialogTitle>
						<DialogDescription>Review and approve or reject this deliverable</DialogDescription>
					</DialogHeader>
					<div className="space-y-4 py-4">
						<div>
							<Label htmlFor="reviewStatus">Review Status *</Label>
							<Select
								value={reviewForm.status}
								onValueChange={(value) => setReviewForm({ ...reviewForm, status: value })}
							>
								<SelectTrigger id="reviewStatus">
									<SelectValue placeholder="Select status" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="approved">Approved</SelectItem>
									<SelectItem value="rejected">Rejected</SelectItem>
									<SelectItem value="revision_requested">Revision Requested</SelectItem>
								</SelectContent>
							</Select>
						</div>
						<div>
							<Label htmlFor="reviewComments">Review Comments</Label>
							<Textarea
								id="reviewComments"
								placeholder="Enter review comments..."
								value={reviewForm.comments}
								onChange={(e) => setReviewForm({ ...reviewForm, comments: e.target.value })}
								rows={4}
							/>
						</div>
					</div>
					<div className="flex justify-end gap-2">
						<Button
							variant="outline"
							onClick={() => {
								setShowReviewDialog(null);
								setReviewForm({ status: "", comments: "" });
							}}
							disabled={isSubmitting}
						>
							Cancel
						</Button>
						<Button
							onClick={() => showReviewDialog && handleReview(showReviewDialog)}
							disabled={isSubmitting || !reviewForm.status}
						>
							{isSubmitting ? (
								<>
									<Icon icon="solar:loading-bold-duotone" className="mr-2 h-4 w-4 animate-spin" />
									Reviewing...
								</>
							) : (
								<>
									<Icon icon="solar:check-circle-bold-duotone" className="mr-2 h-4 w-4" />
									Submit Review
								</>
							)}
						</Button>
					</div>
				</DialogContent>
			</Dialog>
		</div>
	);
}
