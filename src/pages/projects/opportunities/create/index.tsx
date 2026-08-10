import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { Icon } from "@/components/icon";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Slider } from "@/ui/slider";
import { Textarea } from "@/ui/textarea";
import { toast } from "sonner";
import opportunityService from "@/api/services/opportunityService";
import departmentService, { type Department } from "@/api/services/departmentService";
import staffService, { type StaffUser } from "@/api/services/staffService";
import { useStaffInfo } from "@/store/staffStore";
import CountrySelect from "@/components/country-select";
import {
	OPPORTUNITY_DECISIONS,
	OPPORTUNITY_URGENCY_LEVELS,
	type OpportunityDecision,
	type OpportunityUrgency,
} from "@/constants/opportunity-options";

interface NewOpportunityForm {
	department: string;
	country: string;
	name: string;
	legalEntity: string;
	client: string;
	contact: string;
	description: string;
	feedbackDeadline: string;
	operationDate: string;
	winProbability: number;
	winProbabilityDocument: File | null;
	winProbabilityDocumentBase64?: string;
	bidCurrency: string;
	fundAgency: string;
	urgency: OpportunityUrgency;
	supportingDocument: File | null;
	supportingDocumentBase64?: string;
	comment: string;
	year: string;
	status: "open" | "qualified" | "proposal" | "won" | "lost";
	decision: OpportunityDecision;
	value: number;
	expectedCloseDate: string;
	assignedTo: string[]; // Array of staff emails
}

export default function CreateOpportunityPage() {
	const navigate = useNavigate();
	const staffInfo = useStaffInfo();
	const currentUserEmail = staffInfo.email || "";
	const [departments, setDepartments] = useState<Department[]>([]);
	const [isLoadingDepartments, setIsLoadingDepartments] = useState(false);
	const [staffMembers, setStaffMembers] = useState<StaffUser[]>([]);
	const [isLoadingStaff, setIsLoadingStaff] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [newOpportunityForm, setNewOpportunityForm] = useState<NewOpportunityForm>({
		department: "",
		country: "",
		name: "",
		legalEntity: "",
		client: "",
		contact: "",
		description: "",
		feedbackDeadline: "",
		operationDate: "",
		winProbability: 0,
		winProbabilityDocument: null,
		winProbabilityDocumentBase64: undefined,
		bidCurrency: "",
		fundAgency: "",
		urgency: "not_urgent",
		supportingDocument: null,
		supportingDocumentBase64: undefined,
		comment: "",
		year: new Date().getFullYear().toString(),
		status: "open",
		decision: "submitted",
		value: 0,
		expectedCloseDate: "",
		assignedTo: currentUserEmail ? [currentUserEmail] : [], // Pre-select current user
	});

	useEffect(() => {
		loadDepartments();
		loadStaffMembers();
		// Ensure current user is always in assignedTo array on mount
		if (currentUserEmail) {
			setNewOpportunityForm((prev) => {
				if (!prev.assignedTo.includes(currentUserEmail)) {
					return {
						...prev,
						assignedTo: [...prev.assignedTo, currentUserEmail],
					};
				}
				return prev;
			});
		}
	}, [currentUserEmail]);

	const loadDepartments = async () => {
		try {
			setIsLoadingDepartments(true);
			const response = await departmentService.getDepartments({
				status: "active",
				limit: 1000,
			});

			if (response.success && response.data) {
				setDepartments(response.data);
			} else {
				console.error("Failed to load departments:", response);
				toast.error("Failed to load departments");
			}
		} catch (error: any) {
			console.error("Error loading departments:", error);
			toast.error(error.message || "Failed to load departments");
		} finally {
			setIsLoadingDepartments(false);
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
			} else {
				console.error("Failed to load staff members:", backendResponse);
				toast.error("Failed to load staff members");
			}
		} catch (error: any) {
			console.error("Error loading staff members:", error);
			toast.error(error.message || "Failed to load staff members");
		} finally {
			setIsLoadingStaff(false);
		}
	};

	const handleFormChange = (field: keyof NewOpportunityForm, value: string | number | File | null | string[]) => {
		setNewOpportunityForm((prev) => ({
			...prev,
			[field]: value,
		}));
	};

	const handleFileUpload = async (field: "winProbabilityDocument" | "supportingDocument", file: File | null) => {
		if (!file) {
			setNewOpportunityForm((prev) => ({
				...prev,
				[field]: null,
				[`${field}Base64`]: undefined,
			}));
			return;
		}

		// Check file size (max 200MB) - validate BEFORE processing
		const maxSize = 200 * 1024 * 1024; // 200MB
		if (file.size > maxSize) {
			toast.error(`File size must be less than 200MB. Current file size: ${(file.size / 1024 / 1024).toFixed(2)}MB`);
			return;
		}

		// Show loading message for large files
		if (file.size > 10 * 1024 * 1024) {
			// > 10MB
			toast.info(`Processing large file (${(file.size / 1024 / 1024).toFixed(2)}MB). This may take a moment...`);
		}

		try {
			const reader = new FileReader();
			reader.onload = () => {
				const base64String = reader.result as string;
				// Remove data URL prefix if present
				const base64Data = base64String.includes(",") ? base64String.split(",")[1] : base64String;

				// Double-check the base64 size (should not exceed ~267MB for 200MB file)
				// MySQL max_allowed_packet is 300MB, so we add a safety margin
				const maxBase64Size = 300 * 1024 * 1024; // 300MB max
				if (base64Data.length > maxBase64Size) {
					toast.error(`File is too large after encoding. Please upload a smaller file.`);
					return;
				}

				setNewOpportunityForm((prev) => ({
					...prev,
					[field]: file,
					[`${field}Base64`]: base64Data,
				}));

				toast.success(`File "${file.name}" uploaded successfully`);
			};
			reader.onerror = () => {
				console.error("Error reading file");
				toast.error("Failed to read file. Please try again.");
			};
			reader.onprogress = (e) => {
				if (e.lengthComputable && file.size > 10 * 1024 * 1024) {
					const percentLoaded = Math.round((e.loaded / e.total) * 100);
					// Only log progress for very large files to avoid spam
					if (percentLoaded % 25 === 0) {
						console.log(`File upload progress: ${percentLoaded}%`);
					}
				}
			};
			reader.readAsDataURL(file);
		} catch (error) {
			console.error("Error reading file:", error);
			toast.error("Failed to read file. Please try again.");
		}
	};

	const handleSubmitNewOpportunity = async () => {
		try {
			setIsSubmitting(true);

			// Validate required fields
			if (!newOpportunityForm.department?.trim()) {
				toast.error("Please select a department");
				return;
			}
			if (!newOpportunityForm.country?.trim()) {
				toast.error("Please select a country");
				return;
			}
			if (!newOpportunityForm.name?.trim()) {
				toast.error("Please enter an opportunity name");
				return;
			}
			if (!newOpportunityForm.legalEntity?.trim()) {
				toast.error("Please enter a legal entity");
				return;
			}
			if (!newOpportunityForm.client?.trim()) {
				toast.error("Please enter a client name");
				return;
			}
			if (!newOpportunityForm.contact?.trim()) {
				toast.error("Please enter a contact");
				return;
			}
			if (!newOpportunityForm.description?.trim()) {
				toast.error("Please enter a description");
				return;
			}
			if (!newOpportunityForm.bidCurrency?.trim()) {
				toast.error("Please select a bid currency");
				return;
			}
			if (!newOpportunityForm.year?.trim()) {
				toast.error("Please enter a year");
				return;
			}

			// Use base64 data if available, otherwise use filename
			const winProbabilityDoc = newOpportunityForm.winProbabilityDocumentBase64
				? newOpportunityForm.winProbabilityDocumentBase64
				: newOpportunityForm.winProbabilityDocument?.name || undefined;

			const supportingDoc = newOpportunityForm.supportingDocumentBase64
				? newOpportunityForm.supportingDocumentBase64
				: newOpportunityForm.supportingDocument?.name || undefined;

			// Ensure current user is always included in assignedTo
			let assignedToArray = [...newOpportunityForm.assignedTo];
			if (currentUserEmail && !assignedToArray.includes(currentUserEmail)) {
				assignedToArray.push(currentUserEmail);
			}

			const response = await opportunityService.createOpportunity({
				department: newOpportunityForm.department.trim(),
				country: newOpportunityForm.country.trim(),
				name: newOpportunityForm.name.trim(),
				legalEntity: newOpportunityForm.legalEntity.trim(),
				client: newOpportunityForm.client.trim(),
				contact: newOpportunityForm.contact.trim(),
				description: newOpportunityForm.description.trim(),
				feedbackDeadline: newOpportunityForm.feedbackDeadline?.trim() || undefined,
				operationDate: newOpportunityForm.operationDate?.trim() || undefined,
				winProbability: Number(newOpportunityForm.winProbability) || 0,
				winProbabilityDocument: winProbabilityDoc,
				bidCurrency: newOpportunityForm.bidCurrency.trim(),
				fundAgency: newOpportunityForm.fundAgency?.trim() || undefined,
				urgency: newOpportunityForm.urgency || "not_urgent",
				supportingDocument: supportingDoc,
				comment: newOpportunityForm.comment?.trim() || undefined,
				year: newOpportunityForm.year.trim(),
				status: newOpportunityForm.status || "open",
				decision: newOpportunityForm.decision || "submitted",
				value: Number(newOpportunityForm.value) || 0,
				expectedCloseDate: newOpportunityForm.expectedCloseDate?.trim() || undefined,
				assignedTo: assignedToArray.length > 0 ? assignedToArray.join(",") : undefined,
			});

			toast.success(response?.message || "Opportunity created successfully");

			// Navigate back to opportunities list
			navigate("/projects/opportunities");
		} catch (error: any) {
			console.error("Error creating opportunity:", error);
			const errorMessage = error.response?.data?.message || error.message || "Failed to create opportunity";
			toast.error(errorMessage);
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<div className="container mx-auto py-6 space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold tracking-tight">Create New Opportunity</h1>
					<p className="text-muted-foreground">Fill in the information below to create a new business opportunity</p>
				</div>
				<Button variant="outline" onClick={() => navigate("/projects/opportunities")}>
					<Icon icon="solar:arrow-left-bold-duotone" className="mr-2 h-4 w-4" />
					Back to Opportunities
				</Button>
			</div>

			{/* Form */}
			<Card>
				<CardHeader>
					<CardTitle>Opportunity Information</CardTitle>
					<CardDescription>Provide all the necessary details for this opportunity</CardDescription>
				</CardHeader>
				<CardContent>
					<div className="grid gap-6">
						{/* Basic Information */}
						<div className="space-y-4">
							<h3 className="text-lg font-medium">Basic Information</h3>
							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								<div className="space-y-2">
									<Label htmlFor="department">Department</Label>
									<Select
										value={newOpportunityForm.department}
										onValueChange={(value) => handleFormChange("department", value)}
										disabled={isLoadingDepartments}
									>
										<SelectTrigger>
											<SelectValue
												placeholder={isLoadingDepartments ? "Loading departments..." : "Select department"}
											/>
										</SelectTrigger>
										<SelectContent>
											{departments.length === 0 && !isLoadingDepartments ? (
												<SelectItem value="__no_departments__" disabled>
													No departments available
												</SelectItem>
											) : (
												departments.map((dept) => (
													<SelectItem key={dept.id} value={dept.name}>
														{dept.name} {dept.departmentCode && `(${dept.departmentCode})`}
													</SelectItem>
												))
											)}
										</SelectContent>
									</Select>
								</div>
								<div className="space-y-2">
									<Label htmlFor="country">Country</Label>
									<CountrySelect
										id="country"
										value={newOpportunityForm.country}
										onValueChange={(value) => handleFormChange("country", value)}
										placeholder="Select country"
									/>
								</div>
								<div className="space-y-2">
									<Label htmlFor="name">Name</Label>
									<Input
										id="name"
										value={newOpportunityForm.name}
										onChange={(e) => handleFormChange("name", e.target.value)}
										placeholder="Enter opportunity name"
									/>
								</div>
								<div className="space-y-2">
									<Label htmlFor="legalEntity">Legal Entity</Label>
									<Input
										id="legalEntity"
										value={newOpportunityForm.legalEntity}
										onChange={(e) => handleFormChange("legalEntity", e.target.value)}
										placeholder="Enter legal entity name"
									/>
								</div>
								<div className="space-y-2">
									<Label htmlFor="client">Client</Label>
									<Input
										id="client"
										value={newOpportunityForm.client}
										onChange={(e) => handleFormChange("client", e.target.value)}
										placeholder="Enter client name"
									/>
								</div>
								<div className="space-y-2">
									<Label htmlFor="contact">Contact</Label>
									<Input
										id="contact"
										value={newOpportunityForm.contact}
										onChange={(e) => handleFormChange("contact", e.target.value)}
										placeholder="Enter contact person"
									/>
								</div>
							</div>
						</div>

						{/* Project Details */}
						<div className="space-y-4">
							<h3 className="text-lg font-medium">Project Details</h3>
							<div className="space-y-2">
								<Label htmlFor="description">Description</Label>
								<Textarea
									id="description"
									value={newOpportunityForm.description}
									onChange={(e) => handleFormChange("description", e.target.value)}
									placeholder="Enter project description"
									rows={4}
								/>
							</div>
							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								<div className="space-y-2">
									<Label htmlFor="feedbackDeadline">Feedback Deadline</Label>
									<Input
										id="feedbackDeadline"
										type="date"
										value={newOpportunityForm.feedbackDeadline}
										onChange={(e) => handleFormChange("feedbackDeadline", e.target.value)}
									/>
								</div>
								<div className="space-y-2">
									<Label htmlFor="operationDate">Operation Date</Label>
									<Input
										id="operationDate"
										type="date"
										value={newOpportunityForm.operationDate}
										onChange={(e) => handleFormChange("operationDate", e.target.value)}
									/>
								</div>
							</div>
						</div>

						{/* Win Probability */}
						<div className="space-y-4">
							<h3 className="text-lg font-medium">Win Probability</h3>
							<div className="space-y-2">
								<Label htmlFor="winProbability">Win Probability: {newOpportunityForm.winProbability}%</Label>
								<Slider
									id="winProbability"
									value={[newOpportunityForm.winProbability]}
									onValueChange={(value) => handleFormChange("winProbability", value[0])}
									max={100}
									step={1}
									className="w-full"
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="winProbabilityDocument">Win Probability Document</Label>
								<div className="flex items-center space-x-2">
									<Input
										id="winProbabilityDocument"
										type="file"
										accept="*/*"
										onChange={(e) => handleFileUpload("winProbabilityDocument", e.target.files?.[0] || null)}
										className="hidden"
									/>
									<Button
										type="button"
										variant="outline"
										onClick={() => document.getElementById("winProbabilityDocument")?.click()}
									>
										<Icon icon="solar:upload-bold-duotone" className="mr-2 h-4 w-4" />
										Choose File
									</Button>
									{newOpportunityForm.winProbabilityDocument && (
										<Button
											type="button"
											variant="ghost"
											size="sm"
											onClick={() => {
												setNewOpportunityForm((prev) => ({
													...prev,
													winProbabilityDocument: null,
													winProbabilityDocumentBase64: undefined,
												}));
												const input = document.getElementById("winProbabilityDocument") as HTMLInputElement;
												if (input) input.value = "";
											}}
										>
											<Icon icon="solar:trash-bin-trash-bold-duotone" className="h-4 w-4" />
										</Button>
									)}
									{newOpportunityForm.winProbabilityDocument && (
										<div className="flex items-center gap-2 p-2 border rounded-md bg-muted/50">
											<Icon icon="solar:document-bold-duotone" className="h-4 w-4 text-muted-foreground" />
											<div className="flex-1 min-w-0">
												<p className="text-sm font-medium truncate">{newOpportunityForm.winProbabilityDocument.name}</p>
												<p className="text-xs text-muted-foreground">
													{(newOpportunityForm.winProbabilityDocument.size / 1024 / 1024).toFixed(2)} MB
												</p>
											</div>
										</div>
									)}
									{!newOpportunityForm.winProbabilityDocument && (
										<p className="text-sm text-muted-foreground">No file chosen</p>
									)}
								</div>
							</div>
						</div>

						{/* Financial Information */}
						<div className="space-y-4">
							<h3 className="text-lg font-medium">Financial Information</h3>
							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								<div className="space-y-2">
									<Label htmlFor="bidCurrency">Bid Currency</Label>
									<Select
										value={newOpportunityForm.bidCurrency}
										onValueChange={(value) => handleFormChange("bidCurrency", value)}
									>
										<SelectTrigger>
											<SelectValue placeholder="Select currency" />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="USD">USD - US Dollar</SelectItem>
											<SelectItem value="EUR">EUR - Euro</SelectItem>
											<SelectItem value="GBP">GBP - British Pound</SelectItem>
											<SelectItem value="CAD">CAD - Canadian Dollar</SelectItem>
											<SelectItem value="AUD">AUD - Australian Dollar</SelectItem>
											<SelectItem value="JPY">JPY - Japanese Yen</SelectItem>
											<SelectItem value="SGD">SGD - Singapore Dollar</SelectItem>
										</SelectContent>
									</Select>
								</div>
								<div className="space-y-2">
									<Label htmlFor="fundAgency">Fund Agency</Label>
									<Input
										id="fundAgency"
										value={newOpportunityForm.fundAgency}
										onChange={(e) => handleFormChange("fundAgency", e.target.value)}
										placeholder="Enter funding agency"
									/>
								</div>
							</div>
						</div>

						{/* Additional Information */}
						<div className="space-y-4">
							<h3 className="text-lg font-medium">Additional Information</h3>
							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								<div className="space-y-2">
									<Label htmlFor="year">Year</Label>
									<Input
										id="year"
										type="number"
										value={newOpportunityForm.year}
										onChange={(e) => handleFormChange("year", e.target.value)}
										placeholder="Enter year"
									/>
								</div>
							</div>
							<div className="space-y-2">
								<Label htmlFor="supportingDocument">Supporting Document</Label>
								<div className="flex flex-col gap-2">
									<div className="flex items-center space-x-2">
										<Input
											id="supportingDocument"
											type="file"
											accept="*/*"
											onChange={(e) => handleFileUpload("supportingDocument", e.target.files?.[0] || null)}
											className="hidden"
										/>
										<Button
											type="button"
											variant="outline"
											onClick={() => document.getElementById("supportingDocument")?.click()}
										>
											<Icon icon="solar:upload-bold-duotone" className="mr-2 h-4 w-4" />
											Choose File
										</Button>
										{newOpportunityForm.supportingDocument && (
											<Button
												type="button"
												variant="ghost"
												size="sm"
												onClick={() => {
													setNewOpportunityForm((prev) => ({
														...prev,
														supportingDocument: null,
														supportingDocumentBase64: undefined,
													}));
													const input = document.getElementById("supportingDocument") as HTMLInputElement;
													if (input) input.value = "";
												}}
											>
												<Icon icon="solar:trash-bin-trash-bold-duotone" className="h-4 w-4" />
											</Button>
										)}
									</div>
									{newOpportunityForm.supportingDocument && (
										<div className="flex items-center gap-2 p-2 border rounded-md bg-muted/50">
											<Icon icon="solar:document-bold-duotone" className="h-4 w-4 text-muted-foreground" />
											<div className="flex-1 min-w-0">
												<p className="text-sm font-medium truncate">{newOpportunityForm.supportingDocument.name}</p>
												<p className="text-xs text-muted-foreground">
													{(newOpportunityForm.supportingDocument.size / 1024 / 1024).toFixed(2)} MB
												</p>
											</div>
										</div>
									)}
									{!newOpportunityForm.supportingDocument && (
										<p className="text-sm text-muted-foreground">No file chosen</p>
									)}
								</div>
							</div>
							<div className="space-y-2">
								<Label htmlFor="comment">Comment</Label>
								<Textarea
									id="comment"
									value={newOpportunityForm.comment}
									onChange={(e) => handleFormChange("comment", e.target.value)}
									placeholder="Enter any additional comments"
									rows={3}
								/>
							</div>
						</div>

						{/* Urgency & Decision */}
						<div className="space-y-4">
							<h3 className="text-lg font-medium">Urgency & Decision</h3>
							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								<div className="space-y-2">
									<Label htmlFor="urgency">Urgency</Label>
									<Select
										value={newOpportunityForm.urgency}
										onValueChange={(value) => handleFormChange("urgency", value)}
									>
										<SelectTrigger>
											<SelectValue placeholder="Select urgency" />
										</SelectTrigger>
										<SelectContent>
											{OPPORTUNITY_URGENCY_LEVELS.map((item) => (
												<SelectItem key={item.value} value={item.value}>
													{item.label}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</div>
								<div className="space-y-2">
									<Label htmlFor="decision">Decision</Label>
									<Select
										value={newOpportunityForm.decision}
										onValueChange={(value) => handleFormChange("decision", value)}
									>
										<SelectTrigger>
											<SelectValue placeholder="Select decision" />
										</SelectTrigger>
										<SelectContent>
											{OPPORTUNITY_DECISIONS.map((item) => (
												<SelectItem key={item.value} value={item.value}>
													{item.label}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</div>
							</div>
						</div>

						{/* Financial & Assignment */}
						<div className="space-y-4">
							<h3 className="text-lg font-medium">Financial & Assignment</h3>
							<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
								<div className="space-y-2">
									<Label htmlFor="value">Value</Label>
									<Input
										id="value"
										type="number"
										value={newOpportunityForm.value}
										onChange={(e) => handleFormChange("value", parseFloat(e.target.value) || 0)}
										placeholder="Enter opportunity value"
										min="0"
										step="0.01"
									/>
								</div>
								<div className="space-y-2">
									<Label htmlFor="expectedCloseDate">Expected Close Date</Label>
									<Input
										id="expectedCloseDate"
										type="date"
										value={newOpportunityForm.expectedCloseDate}
										onChange={(e) => handleFormChange("expectedCloseDate", e.target.value)}
									/>
								</div>
								<div className="space-y-2">
									<Label htmlFor="assignedTo">Assigned To</Label>
									<div className="border rounded-md p-3 max-h-48 overflow-y-auto space-y-2">
										{isLoadingStaff ? (
											<p className="text-sm text-muted-foreground">Loading staff members...</p>
										) : staffMembers.length === 0 ? (
											<p className="text-sm text-muted-foreground">No staff members available</p>
										) : (
											staffMembers.map((staff) => {
												const isSelected = newOpportunityForm.assignedTo.includes(staff.email);
												const isCurrentUser = staff.email === currentUserEmail;
												const isDisabled = isCurrentUser && isSelected; // Disable unchecking current user
												return (
													<div
														key={staff.id}
														className={`flex items-center gap-3 p-2 rounded-md transition-colors ${
															isDisabled
																? "bg-primary/10 border border-primary opacity-75 cursor-not-allowed"
																: isSelected
																	? "bg-primary/10 border border-primary cursor-pointer"
																	: "hover:bg-muted border border-transparent cursor-pointer"
														}`}
														onClick={() => {
															// Prevent unchecking current user
															if (isDisabled) {
																toast.info(
																	"You cannot remove yourself from the assignment. You are the creator of this opportunity.",
																);
																return;
															}
															const currentAssigned = [...newOpportunityForm.assignedTo];
															if (isSelected) {
																const index = currentAssigned.indexOf(staff.email);
																if (index > -1) {
																	currentAssigned.splice(index, 1);
																}
															} else {
																currentAssigned.push(staff.email);
															}
															handleFormChange("assignedTo", currentAssigned);
														}}
													>
														<div
															className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
																isSelected ? "border-primary bg-primary" : "border-muted-foreground"
															}`}
														>
															{isSelected && (
																<Icon icon="solar:check-bold-duotone" className="h-3 w-3 text-primary-foreground" />
															)}
														</div>
														<div className="flex-1">
															<p className="text-sm font-medium">
																{staff.firstName} {staff.lastName}
																{isCurrentUser && <span className="ml-2 text-xs text-muted-foreground">(You)</span>}
															</p>
															{staff.position && <p className="text-xs text-muted-foreground">{staff.position}</p>}
														</div>
													</div>
												);
											})
										)}
									</div>
									{newOpportunityForm.assignedTo.length > 0 && (
										<p className="text-xs text-muted-foreground mt-2">
											{newOpportunityForm.assignedTo.length} staff member
											{newOpportunityForm.assignedTo.length !== 1 ? "s" : ""} selected
										</p>
									)}
								</div>
							</div>
						</div>

						{/* Form Actions */}
						<div className="flex justify-end space-x-2 pt-4 border-t">
							<Button variant="outline" onClick={() => navigate("/projects/opportunities")} disabled={isSubmitting}>
								Cancel
							</Button>
							<Button onClick={handleSubmitNewOpportunity} disabled={isSubmitting}>
								{isSubmitting ? (
									<>
										<Icon icon="solar:loading-bold-duotone" className="mr-2 h-4 w-4 animate-spin" />
										Creating...
									</>
								) : (
									<>
										<Icon icon="solar:add-circle-bold-duotone" className="mr-2 h-4 w-4" />
										Create Opportunity
									</>
								)}
							</Button>
						</div>
					</div>
				</CardContent>
			</Card>
		</div>
	);
}
