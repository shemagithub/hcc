import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Icon } from "@/components/icon";
import { Avatar, AvatarFallback, AvatarImage } from "@/ui/avatar";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Textarea } from "@/ui/textarea";
import { Text, Title } from "@/ui/typography";
import { toast } from "sonner";
import eoiService, { type CreateEOIRequest } from "@/api/services/eoiService";
import opportunityService from "@/api/services/opportunityService";
import staffService, { type StaffUser } from "@/api/services/staffService";

export default function CreateEOIPage() {
	const navigate = useNavigate();
	const [searchParams] = useSearchParams();
	const opportunityId = searchParams.get("opportunityId");
	const [linkedOpportunityName, setLinkedOpportunityName] = useState<string | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLoadingStaff, setIsLoadingStaff] = useState(false);
	const [staffMembers, setStaffMembers] = useState<StaffUser[]>([]);

	const [formData, setFormData] = useState<CreateEOIRequest>({
		title: "",
		organization: "",
		submissionDate: new Date().toISOString().split("T")[0],
		deadline: "",
		status: "draft",
		value: 0,
		assignedTo: undefined,
		description: "",
		requirements: [],
	});

	const [selectedStaff, setSelectedStaff] = useState<string[]>([]);

	const [newRequirement, setNewRequirement] = useState("");

	useEffect(() => {
		loadStaffMembers();
	}, []);

	useEffect(() => {
		if (opportunityId) {
			void loadLinkedOpportunity(opportunityId);
		}
	}, [opportunityId]);

	const loadLinkedOpportunity = async (id: string) => {
		try {
			const response = await opportunityService.getOpportunityById(id);
			const opportunity = response?.data;
			if (!opportunity) return;

			setLinkedOpportunityName(opportunity.name);
			setFormData((prev) => ({
				...prev,
				title: opportunity.name,
				organization: opportunity.client,
				description: opportunity.description || prev.description,
				value: opportunity.value || prev.value,
				deadline: opportunity.feedbackDeadline || opportunity.expectedCloseDate || prev.deadline,
			}));

			if (opportunity.assignedTo) {
				setSelectedStaff(
					opportunity.assignedTo
						.split(",")
						.map((item) => item.trim())
						.filter(Boolean),
				);
			}
		} catch (error: any) {
			console.error("Error loading linked opportunity:", error);
			toast.error(error.message || "Failed to load linked opportunity");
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

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		// Validation
		if (
			!formData.title ||
			!formData.organization ||
			!formData.submissionDate ||
			!formData.deadline ||
			!formData.description
		) {
			toast.error("Please fill in all required fields");
			return;
		}

		if (new Date(formData.submissionDate) > new Date(formData.deadline)) {
			toast.error("Deadline must be after submission date");
			return;
		}

		try {
			setIsSubmitting(true);
			// Join selected staff names with comma for backend
			const submitData = {
				...formData,
				assignedTo: selectedStaff.length > 0 ? selectedStaff.join(", ") : undefined,
			};
			await eoiService.createEOI(submitData);
			toast.success("EOI created successfully");
			navigate("/projects/eoi");
		} catch (error: any) {
			console.error("Error creating EOI:", error);
			toast.error(error.message || "Failed to create EOI");
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleAddRequirement = () => {
		if (newRequirement.trim()) {
			setFormData({
				...formData,
				requirements: [...(formData.requirements || []), newRequirement.trim()],
			});
			setNewRequirement("");
		}
	};

	const handleRemoveRequirement = (index: number) => {
		const updatedRequirements = formData.requirements?.filter((_, i) => i !== index) || [];
		setFormData({
			...formData,
			requirements: updatedRequirements,
		});
	};

	const handleStaffToggle = (staffName: string) => {
		setSelectedStaff((prev) =>
			prev.includes(staffName) ? prev.filter((name) => name !== staffName) : [...prev, staffName],
		);
	};

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<Title as="h1" className="text-3xl font-bold">
						Create New EOI
					</Title>
					<Text className="text-muted-foreground">Submit a new Expression of Interest for potential projects</Text>
				</div>
				<Button variant="outline" onClick={() => navigate("/projects/eoi")}>
					<Icon icon="solar:arrow-left-bold-duotone" className="mr-2 h-4 w-4" />
					Back to EOIs
				</Button>
			</div>

			{linkedOpportunityName ? (
				<Card className="border-primary/20 bg-primary/5">
					<CardContent className="flex items-center gap-3 py-4">
						<Icon icon="solar:target-bold-duotone" className="h-5 w-5 text-primary" />
						<div>
							<p className="text-sm font-medium">Managing Expression of Interest for</p>
							<p className="text-sm text-muted-foreground">{linkedOpportunityName}</p>
						</div>
					</CardContent>
				</Card>
			) : null}

			{/* Form */}
			<Card>
				<CardHeader>
					<CardTitle>EOI Information</CardTitle>
					<CardDescription>Fill in the details for the new Expression of Interest</CardDescription>
				</CardHeader>
				<CardContent>
					<form onSubmit={handleSubmit} className="space-y-6">
						{/* Basic Information */}
						<div className="space-y-4">
							<h3 className="text-lg font-medium">Basic Information</h3>
							<div className="grid grid-cols-2 gap-4">
								<div className="space-y-2">
									<Label htmlFor="title">
										Title <span className="text-destructive">*</span>
									</Label>
									<Input
										id="title"
										value={formData.title}
										onChange={(e) => setFormData({ ...formData, title: e.target.value })}
										placeholder="EOI title"
										required
									/>
								</div>
								<div className="space-y-2">
									<Label htmlFor="organization">
										Organization <span className="text-destructive">*</span>
									</Label>
									<Input
										id="organization"
										value={formData.organization}
										onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
										placeholder="Organization name"
										required
									/>
								</div>
							</div>
						</div>

						{/* Dates */}
						<div className="space-y-4">
							<h3 className="text-lg font-medium">Dates</h3>
							<div className="grid grid-cols-2 gap-4">
								<div className="space-y-2">
									<Label htmlFor="submissionDate">
										Submission Date <span className="text-destructive">*</span>
									</Label>
									<Input
										id="submissionDate"
										type="date"
										value={formData.submissionDate}
										onChange={(e) => setFormData({ ...formData, submissionDate: e.target.value })}
										required
									/>
								</div>
								<div className="space-y-2">
									<Label htmlFor="deadline">
										Deadline <span className="text-destructive">*</span>
									</Label>
									<Input
										id="deadline"
										type="date"
										value={formData.deadline}
										onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
										required
									/>
								</div>
							</div>
						</div>

						{/* Status */}
						<div className="space-y-4">
							<h3 className="text-lg font-medium">Status</h3>
							<div className="grid grid-cols-1 gap-4">
								<div className="space-y-2">
									<Label htmlFor="status">Status</Label>
									<Select
										value={formData.status}
										onValueChange={(value: any) => setFormData({ ...formData, status: value })}
									>
										<SelectTrigger id="status">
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
																isSelected ? "border-primary bg-primary/10" : "border-gray-200 hover:border-gray-300"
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
									<Label htmlFor="value">Project Value</Label>
									<Input
										id="value"
										type="number"
										min="0"
										step="0.01"
										value={formData.value || 0}
										onChange={(e) => setFormData({ ...formData, value: parseFloat(e.target.value) || 0 })}
										placeholder="0.00"
									/>
								</div>
							</div>
						</div>

						{/* Description */}
						<div className="space-y-4">
							<h3 className="text-lg font-medium">Description</h3>
							<div className="space-y-2">
								<Label htmlFor="description">
									Description <span className="text-destructive">*</span>
								</Label>
								<Textarea
									id="description"
									value={formData.description}
									onChange={(e) => setFormData({ ...formData, description: e.target.value })}
									placeholder="Describe the Expression of Interest..."
									rows={6}
									required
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
								{formData.requirements && formData.requirements.length > 0 && (
									<div className="space-y-2">
										{formData.requirements.map((req, index) => (
											<div key={index} className="flex items-center justify-between p-2 bg-muted rounded-md">
												<Text className="text-sm">{req}</Text>
												<Button type="button" variant="ghost" size="sm" onClick={() => handleRemoveRequirement(index)}>
													<Icon icon="solar:trash-bin-trash-bold-duotone" className="h-4 w-4 text-destructive" />
												</Button>
											</div>
										))}
									</div>
								)}
							</div>
						</div>

						{/* Actions */}
						<div className="flex justify-end gap-4 pt-4 border-t">
							<Button type="button" variant="outline" onClick={() => navigate("/projects/eoi")}>
								Cancel
							</Button>
							<Button type="submit" disabled={isSubmitting}>
								{isSubmitting ? "Creating..." : "Create EOI"}
							</Button>
						</div>
					</form>
				</CardContent>
			</Card>
		</div>
	);
}
