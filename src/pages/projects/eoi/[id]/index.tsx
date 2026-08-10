import { useState, useEffect } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router";
import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Textarea } from "@/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/ui/tabs";
import { Text, Title } from "@/ui/typography";
import { Avatar, AvatarFallback, AvatarImage } from "@/ui/avatar";
import { ScrollArea } from "@/ui/scroll-area";
import { toast } from "sonner";
import eoiService, { type EOI, type UpdateEOIRequest } from "@/api/services/eoiService";
import staffService, { type StaffUser } from "@/api/services/staffService";
import { DocumentAttachmentField } from "@/components/document-attachment/attachment-field";
import { useCurrencyFormat } from "@/hooks/use-currency-format";

const statusColors = {
	draft: "secondary",
	submitted: "default",
	under_review: "warning",
	shortlisted: "success",
	rejected: "destructive",
	accepted: "success",
} as const;

export default function EOIDetailsPage() {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const [searchParams, setSearchParams] = useSearchParams();
	const { formatCurrency } = useCurrencyFormat();

	const [eoi, setEoi] = useState<EOI | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [isUpdating, setIsUpdating] = useState(false);
	const [isLoadingStaff, setIsLoadingStaff] = useState(false);
	const [staffMembers, setStaffMembers] = useState<StaffUser[]>([]);
	const [selectedStaff, setSelectedStaff] = useState<string[]>([]);
	const [activeTab, setActiveTab] = useState<string>(searchParams.get("tab") || "view");
	const [updateForm, setUpdateForm] = useState<Partial<UpdateEOIRequest>>({});
	const [newRequirement, setNewRequirement] = useState("");

	useEffect(() => {
		if (id) {
			fetchEOI();
			loadStaffMembers();
		}
	}, [id]);

	useEffect(() => {
		const tab = searchParams.get("tab") || "view";
		setActiveTab(tab);
	}, [searchParams]);

	const fetchEOI = async () => {
		if (!id) return;

		setIsLoading(true);
		try {
			const response = await eoiService.getEOIById(id);
			const eoiData = response?.data || response;

			if (eoiData && (eoiData.id || eoiData.dbId)) {
				setEoi(eoiData);
				setUpdateForm(eoiData);

				// Parse assigned staff from comma-separated string
				if (eoiData.assignedTo) {
					setSelectedStaff(eoiData.assignedTo.split(", ").filter(Boolean));
				}
			} else {
				console.error("Invalid EOI data:", response);
				toast.error("EOI not found or invalid data format");
				navigate("/projects/eoi");
			}
		} catch (error: any) {
			console.error("Error fetching EOI:", error);
			const errorMessage = error.response?.data?.message || error.message || "Failed to load EOI";
			toast.error(errorMessage);
			setTimeout(() => {
				navigate("/projects/eoi");
			}, 2000);
		} finally {
			setIsLoading(false);
		}
	};

	const loadStaffMembers = async () => {
		try {
			setIsLoadingStaff(true);
			const response: any = await staffService.getStaffList({
				status: "active",
				limit: 1000,
			});

			let backendResponse = response;
			if (response && typeof response === "object" && "data" in response && "status" in response) {
				backendResponse = response.data;
			}

			if (backendResponse?.success && Array.isArray(backendResponse.data)) {
				setStaffMembers(backendResponse.data);
			} else if (Array.isArray(backendResponse?.data)) {
				setStaffMembers(backendResponse.data);
			} else if (Array.isArray(backendResponse)) {
				setStaffMembers(backendResponse);
			}
		} catch (error: any) {
			console.error("Error loading staff members:", error);
		} finally {
			setIsLoadingStaff(false);
		}
	};

	const handleTabChange = (value: string) => {
		setActiveTab(value);
		setSearchParams({ tab: value });
	};

	const handleUpdate = async () => {
		if (!eoi || !id) return;

		setIsUpdating(true);
		try {
			const idToUse = eoi.dbId || eoi.id || id;
			const updateData: any = { ...updateForm };

			delete updateData.id;
			delete updateData.dbId;
			delete updateData.createdAt;
			delete updateData.updatedAt;

			// Join selected staff names with comma for backend
			if (selectedStaff.length > 0) {
				updateData.assignedTo = selectedStaff.join(", ");
			}

			const response = await eoiService.updateEOI(idToUse, updateData);

			toast.success(response?.message || "EOI updated successfully");
			await fetchEOI();
			setActiveTab("view");
			setSearchParams({ tab: "view" });
		} catch (error: any) {
			console.error("Error updating EOI:", error);
			toast.error(error.message || "Failed to update EOI");
		} finally {
			setIsUpdating(false);
		}
	};

	const handleAddRequirement = () => {
		if (newRequirement.trim()) {
			setUpdateForm({
				...updateForm,
				requirements: [...(updateForm.requirements || []), newRequirement.trim()],
			});
			setNewRequirement("");
		}
	};

	const handleRemoveRequirement = (index: number) => {
		const updatedRequirements = updateForm.requirements?.filter((_, i) => i !== index) || [];
		setUpdateForm({
			...updateForm,
			requirements: updatedRequirements,
		});
	};

	const handleStaffToggle = (staffName: string) => {
		setSelectedStaff((prev) =>
			prev.includes(staffName) ? prev.filter((name) => name !== staffName) : [...prev, staffName],
		);
	};

	const getStatusLabel = (status: string) => {
		return status
			.split("_")
			.map((word) => word.charAt(0).toUpperCase() + word.slice(1))
			.join(" ");
	};

	if (isLoading) {
		return (
			<div className="flex items-center justify-center min-h-screen">
				<div className="text-muted-foreground">Loading EOI...</div>
			</div>
		);
	}

	if (!eoi) {
		return (
			<div className="flex items-center justify-center min-h-screen">
				<div className="text-muted-foreground">EOI not found</div>
			</div>
		);
	}

	return (
		<div className="container mx-auto py-6 space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div className="flex items-center gap-4">
					<Button variant="ghost" size="sm" onClick={() => navigate("/projects/eoi")}>
						<Icon icon="solar:arrow-left-bold-duotone" className="h-4 w-4 mr-2" />
						Back to EOIs
					</Button>
					<div>
						<h1 className="text-2xl font-bold">{eoi.title || "EOI Details"}</h1>
						<p className="text-sm text-muted-foreground">{eoi.id}</p>
					</div>
				</div>
			</div>

			{/* Tabs */}
			<Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
				<TabsList className="grid w-full max-w-md grid-cols-2">
					<TabsTrigger value="view">View</TabsTrigger>
					<TabsTrigger value="edit">Edit</TabsTrigger>
				</TabsList>

				{/* View Tab */}
				<TabsContent value="view" className="mt-6">
					<Card>
						<CardHeader>
							<CardTitle>EOI Information</CardTitle>
							<CardDescription>View all details of this Expression of Interest</CardDescription>
						</CardHeader>
						<CardContent>
							<ScrollArea className="h-[calc(100vh-300px)]">
								<div className="grid gap-6 py-4">
									{/* Basic Information */}
									<div className="space-y-4">
										<h3 className="text-lg font-medium">Basic Information</h3>
										<div className="grid grid-cols-2 gap-4">
											<div>
												<Label className="text-sm font-medium">EOI ID</Label>
												<p className="text-sm text-muted-foreground font-medium">{eoi.id || "-"}</p>
											</div>
											<div>
												<Label className="text-sm font-medium">Title</Label>
												<p className="text-sm text-muted-foreground font-medium">{eoi.title || "-"}</p>
											</div>
											<div>
												<Label className="text-sm font-medium">Organization</Label>
												<p className="text-sm text-muted-foreground">{eoi.organization || "-"}</p>
											</div>
											<div>
												<Label className="text-sm font-medium">Status</Label>
												<div className="mt-1">
													<Badge variant={statusColors[eoi.status]}>{getStatusLabel(eoi.status)}</Badge>
												</div>
											</div>
										</div>
									</div>

									{/* Dates */}
									<div className="space-y-4">
										<h3 className="text-lg font-medium">Dates</h3>
										<div className="grid grid-cols-2 gap-4">
											<div>
												<Label className="text-sm font-medium">Submission Date</Label>
												<p className="text-sm text-muted-foreground">{eoi.submissionDate || "-"}</p>
											</div>
											<div>
												<Label className="text-sm font-medium">Deadline</Label>
												<p className="text-sm text-muted-foreground">{eoi.deadline || "-"}</p>
											</div>
										</div>
									</div>

									{/* Financial Information */}
									<div className="space-y-4">
										<h3 className="text-lg font-medium">Financial Information</h3>
										<div className="grid grid-cols-2 gap-4">
											<div>
												<Label className="text-sm font-medium">Project Value</Label>
												<p className="text-sm text-muted-foreground font-medium">{formatCurrency(eoi.value || 0)}</p>
											</div>
										</div>
									</div>

									{/* Assignment */}
									<div className="space-y-4">
										<h3 className="text-lg font-medium">Assigned To</h3>
										<div>
											<Label className="text-sm font-medium">Staff Members</Label>
											{eoi.assignedTo ? (
												<div className="mt-2 space-y-2">
													{eoi.assignedTo.split(", ").map((name, index) => (
														<p key={index} className="text-sm text-muted-foreground">
															{name}
														</p>
													))}
												</div>
											) : (
												<p className="text-sm text-muted-foreground">Not assigned</p>
											)}
										</div>
									</div>

									{/* Description */}
									<div className="space-y-4">
										<h3 className="text-lg font-medium">Description</h3>
										<div>
											<Label className="text-sm font-medium">Description</Label>
											<p className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap">{eoi.description || "-"}</p>
										</div>
									</div>

									{/* Requirements */}
									{eoi.requirements && eoi.requirements.length > 0 && (
										<div className="space-y-4">
											<h3 className="text-lg font-medium">Requirements</h3>
											<div>
												<Label className="text-sm font-medium">Requirements List</Label>
												<ul className="mt-2 space-y-2">
													{eoi.requirements.map((req, index) => (
														<li key={index} className="flex items-center text-sm text-muted-foreground">
															<Icon icon="solar:check-circle-bold-duotone" className="h-4 w-4 mr-2 text-green-500" />
															{req}
														</li>
													))}
												</ul>
											</div>
										</div>
									)}

									{/* Attached File */}
									<div className="space-y-4">
										<h3 className="text-lg font-medium">Attached File</h3>
										<DocumentAttachmentField
											label="EOI Attachment"
											fileData={eoi.attachedDocument}
											fileName={eoi.attachedDocumentName}
											viewerId={String(eoi.dbId || eoi.id)}
											defaultName="eoi-attachment"
										/>
									</div>

									{/* System Information */}
									<div className="space-y-4">
										<h3 className="text-lg font-medium">System Information</h3>
										<div className="grid grid-cols-2 gap-4">
											<div>
												<Label className="text-sm font-medium">Created At</Label>
												<p className="text-sm text-muted-foreground">
													{eoi.createdAt ? new Date(eoi.createdAt).toLocaleString() : "-"}
												</p>
											</div>
											<div>
												<Label className="text-sm font-medium">Updated At</Label>
												<p className="text-sm text-muted-foreground">
													{eoi.updatedAt ? new Date(eoi.updatedAt).toLocaleString() : "-"}
												</p>
											</div>
										</div>
									</div>
								</div>
							</ScrollArea>
						</CardContent>
					</Card>
				</TabsContent>

				{/* Edit Tab */}
				<TabsContent value="edit" className="mt-6">
					<Card>
						<CardHeader>
							<CardTitle>Edit EOI</CardTitle>
							<CardDescription>Modify the EOI information</CardDescription>
						</CardHeader>
						<CardContent>
							<ScrollArea className="h-[calc(100vh-300px)]">
								<div className="grid gap-6 py-4">
									{/* Basic Information */}
									<div className="space-y-4">
										<h3 className="text-lg font-medium">Basic Information</h3>
										<div className="grid grid-cols-2 gap-4">
											<div className="space-y-2">
												<Label htmlFor="edit-title">
													Title <span className="text-destructive">*</span>
												</Label>
												<Input
													id="edit-title"
													value={updateForm.title || ""}
													onChange={(e) => setUpdateForm({ ...updateForm, title: e.target.value })}
												/>
											</div>
											<div className="space-y-2">
												<Label htmlFor="edit-organization">
													Organization <span className="text-destructive">*</span>
												</Label>
												<Input
													id="edit-organization"
													value={updateForm.organization || ""}
													onChange={(e) => setUpdateForm({ ...updateForm, organization: e.target.value })}
												/>
											</div>
										</div>
									</div>

									{/* Dates */}
									<div className="space-y-4">
										<h3 className="text-lg font-medium">Dates</h3>
										<div className="grid grid-cols-2 gap-4">
											<div className="space-y-2">
												<Label htmlFor="edit-submissionDate">
													Submission Date <span className="text-destructive">*</span>
												</Label>
												<Input
													id="edit-submissionDate"
													type="date"
													value={updateForm.submissionDate || ""}
													onChange={(e) => setUpdateForm({ ...updateForm, submissionDate: e.target.value })}
												/>
											</div>
											<div className="space-y-2">
												<Label htmlFor="edit-deadline">
													Deadline <span className="text-destructive">*</span>
												</Label>
												<Input
													id="edit-deadline"
													type="date"
													value={updateForm.deadline || ""}
													onChange={(e) => setUpdateForm({ ...updateForm, deadline: e.target.value })}
												/>
											</div>
										</div>
									</div>

									{/* Status */}
									<div className="space-y-4">
										<h3 className="text-lg font-medium">Status</h3>
										<div className="grid grid-cols-1 gap-4">
											<div className="space-y-2">
												<Label htmlFor="edit-status">Status</Label>
												<Select
													value={updateForm.status || "draft"}
													onValueChange={(value: any) => setUpdateForm({ ...updateForm, status: value })}
												>
													<SelectTrigger id="edit-status">
														<SelectValue />
													</SelectTrigger>
													<SelectContent>
														<SelectItem value="draft">Draft</SelectItem>
														<SelectItem value="submitted">Submitted</SelectItem>
														<SelectItem value="under_review">Under Review</SelectItem>
														<SelectItem value="shortlisted">Shortlisted</SelectItem>
														<SelectItem value="rejected">Rejected</SelectItem>
														<SelectItem value="accepted">Accepted</SelectItem>
													</SelectContent>
												</Select>
											</div>
										</div>
									</div>

									{/* Assigned To */}
									<div className="space-y-4">
										<h3 className="text-lg font-medium">Assigned To</h3>
										<div className="space-y-2">
											{isLoadingStaff ? (
												<Text className="text-muted-foreground">Loading staff members...</Text>
											) : staffMembers.length === 0 ? (
												<Text className="text-muted-foreground">No staff members available</Text>
											) : (
												<>
													<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[300px] overflow-y-auto p-2 border rounded-lg">
														{staffMembers
															.filter((staff) => staff.status === "active")
															.map((staff) => {
																const staffName = `${staff.firstName} ${staff.lastName}`;
																const isSelected = selectedStaff.includes(staffName);
																return (
																	<div
																		key={staff.id}
																		className={`p-3 border rounded-lg cursor-pointer transition-all ${
																			isSelected
																				? "border-primary bg-primary/10"
																				: "border-gray-200 hover:border-gray-300"
																		}`}
																		onClick={() => handleStaffToggle(staffName)}
																	>
																		<div className="flex items-center gap-3">
																			<div
																				className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
																					isSelected ? "border-primary bg-primary" : "border-gray-300"
																				}`}
																			>
																				{isSelected && (
																					<Icon
																						icon="solar:check-bold-duotone"
																						size={12}
																						className="text-primary-foreground"
																					/>
																				)}
																			</div>
																			<Avatar className="h-10 w-10">
																				<AvatarImage src={staff.profileImage || staff.avatar} />
																				<AvatarFallback>
																					{staff.firstName?.[0] || ""}
																					{staff.lastName?.[0] || ""}
																				</AvatarFallback>
																			</Avatar>
																			<div className="flex-1">
																				<Text className="font-medium">
																					{staff.firstName} {staff.lastName}
																				</Text>
																				{staff.position && (
																					<Text variant="body2" className="text-muted-foreground">
																						{staff.position}
																					</Text>
																				)}
																			</div>
																		</div>
																	</div>
																);
															})}
													</div>
													<Text variant="body2" className="text-muted-foreground">
														{selectedStaff.length} staff member{selectedStaff.length !== 1 ? "s" : ""} selected
													</Text>
												</>
											)}
										</div>
									</div>

									{/* Financial Information */}
									<div className="space-y-4">
										<h3 className="text-lg font-medium">Financial Information</h3>
										<div className="grid grid-cols-1 gap-4">
											<div className="space-y-2">
												<Label htmlFor="edit-value">Project Value</Label>
												<Input
													id="edit-value"
													type="number"
													min="0"
													step="0.01"
													value={updateForm.value || 0}
													onChange={(e) => setUpdateForm({ ...updateForm, value: parseFloat(e.target.value) || 0 })}
												/>
											</div>
										</div>
									</div>

									{/* Description */}
									<div className="space-y-4">
										<h3 className="text-lg font-medium">Description</h3>
										<div className="space-y-2">
											<Label htmlFor="edit-description">
												Description <span className="text-destructive">*</span>
											</Label>
											<Textarea
												id="edit-description"
												value={updateForm.description || ""}
												onChange={(e) => setUpdateForm({ ...updateForm, description: e.target.value })}
												rows={6}
											/>
										</div>
									</div>

									{/* Requirements */}
									<div className="space-y-4">
										<h3 className="text-lg font-medium">Requirements</h3>
										<div className="space-y-2">
											<div className="flex gap-2">
												<Input
													value={newRequirement}
													onChange={(e) => setNewRequirement(e.target.value)}
													placeholder="Add a requirement"
													onKeyPress={(e) => {
														if (e.key === "Enter") {
															e.preventDefault();
															handleAddRequirement();
														}
													}}
												/>
												<Button type="button" onClick={handleAddRequirement} variant="outline">
													<Icon icon="solar:add-circle-bold-duotone" className="h-4 w-4 mr-2" />
													Add
												</Button>
											</div>
											{updateForm.requirements && updateForm.requirements.length > 0 && (
												<div className="space-y-2">
													{updateForm.requirements.map((req, index) => (
														<div key={index} className="flex items-center justify-between p-2 bg-muted rounded-md">
															<Text className="text-sm">{req}</Text>
															<Button
																type="button"
																variant="ghost"
																size="sm"
																onClick={() => handleRemoveRequirement(index)}
															>
																<Icon icon="solar:trash-bin-trash-bold-duotone" className="h-4 w-4 text-destructive" />
															</Button>
														</div>
													))}
												</div>
											)}
										</div>
									</div>

									<div className="space-y-4">
										<h3 className="text-lg font-medium">Attached File</h3>
										<DocumentAttachmentField
											label="EOI Attachment"
											fileData={updateForm.attachedDocument}
											fileName={updateForm.attachedDocumentName}
											viewerId={String(eoi.dbId || eoi.id)}
											defaultName="eoi-attachment"
											editable
											onChange={({ fileData, fileName }) =>
												setUpdateForm((prev) => ({
													...prev,
													attachedDocument: fileData,
													attachedDocumentName: fileName,
												}))
											}
										/>
									</div>

									<div className="flex justify-end gap-2 mt-6">
										<Button
											variant="outline"
											onClick={() => {
												setUpdateForm(eoi); // Reset form
												setSelectedStaff(eoi.assignedTo ? eoi.assignedTo.split(", ").filter(Boolean) : []);
												handleTabChange("view");
											}}
											disabled={isUpdating}
										>
											Cancel
										</Button>
										<Button onClick={handleUpdate} disabled={isUpdating}>
											{isUpdating ? "Updating..." : "Update EOI"}
										</Button>
									</div>
								</div>
							</ScrollArea>
						</CardContent>
					</Card>
				</TabsContent>
			</Tabs>
		</div>
	);
}
