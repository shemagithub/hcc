import { Icon } from "@/components/icon";
import { Button } from "@/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Textarea } from "@/ui/textarea";
import { Text, Title } from "@/ui/typography";
import { Avatar, AvatarFallback, AvatarImage } from "@/ui/avatar";
import { Badge } from "@/ui/badge";
import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";
import projectService, { type CreateProjectRequest } from "@/api/services/projectService";
import opportunityService, { type Opportunity } from "@/api/services/opportunityService";
import staffService, { type StaffUser } from "@/api/services/staffService";
import departmentService, { type Department } from "@/api/services/departmentService";
import documentService, { type CreateDocumentRequest } from "@/api/services/documentService";
import { useCurrentUserDepartment } from "@/hooks/use-current-user-department";

const priorityOptions = ["Low", "Medium", "High", "Critical"];

export default function CreateProject() {
	const navigate = useNavigate();
	const [searchParams] = useSearchParams();
	const { departmentName, hasDepartment } = useCurrentUserDepartment();
	const [isLoadingOpportunities, setIsLoadingOpportunities] = useState(false);
	const [isLoadingStaff, setIsLoadingStaff] = useState(false);
	const [isLoadingDepartments, setIsLoadingDepartments] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [approvedOpportunities, setApprovedOpportunities] = useState<Opportunity[]>([]);
	const [staffMembers, setStaffMembers] = useState<StaffUser[]>([]);
	const [departments, setDepartments] = useState<Department[]>([]);
	const [projectSource, setProjectSource] = useState<"opportunity" | "new">("new");
	const [selectedOpportunityId, setSelectedOpportunityId] = useState<string>("");

	const [formData, setFormData] = useState({
		name: "",
		client: "",
		department: "__none__",
		manager: "",
		startDate: "",
		endDate: "",
		budget: "",
		description: "",
		priority: "Medium",
		selectedTeam: [] as number[],
		milestones: [] as Array<{ name: string; date: string; description: string }>,
		location: "",
		documents: [] as Array<{ id: string; name: string; file: File; base64?: string; size: number; type: string }>,
	});

	const [isDragging, setIsDragging] = useState(false);
	const fileInputRef = useRef<HTMLInputElement | null>(null);

	const [newMilestone, setNewMilestone] = useState({
		name: "",
		date: "",
		description: "",
	});

	// Load approved opportunities - fetch only opportunities with decision = "approved"
	const loadApprovedOpportunities = async () => {
		try {
			setIsLoadingOpportunities(true);
			console.log("📋 Loading approved opportunities...");

			// Fetch only approved opportunities from backend using decision filter
			const response = await opportunityService.getOpportunities({
				decision: "approved", // Filter by approved decision on backend
				limit: 1000, // Get all approved opportunities
				includeAll: true, // Include all opportunities regardless of assignment
			});

			console.log("📋 Approved opportunities response:", response);
			console.log("📋 Response type:", Array.isArray(response) ? "array" : typeof response);
			console.log("📋 Response success:", (response as any)?.success);
			console.log(
				"📋 Response data type:",
				Array.isArray((response as any)?.data) ? "array" : typeof (response as any)?.data,
			);
			console.log(
				"📋 Response length:",
				Array.isArray(response)
					? response.length
					: Array.isArray((response as any)?.data)
						? (response as any).data.length
						: "N/A",
			);

			// Handle different response structures
			let opportunitiesArray: Opportunity[] = [];

			if (Array.isArray(response)) {
				// Response is directly an array
				console.log("📋 Response is directly an array");
				opportunitiesArray = response;
			} else if (
				response &&
				typeof response === "object" &&
				"success" in response &&
				(response as any).success &&
				(response as any).data
			) {
				// Response has {success: true, data: [...]} structure
				console.log("📋 Response has success/data structure");
				opportunitiesArray = Array.isArray((response as any).data) ? (response as any).data : [];
			} else if (
				response &&
				typeof response === "object" &&
				"data" in response &&
				Array.isArray((response as any).data)
			) {
				// Response has {data: [...]} structure
				console.log("📋 Response has data array structure");
				opportunitiesArray = (response as any).data;
			} else {
				console.warn("📋 Unexpected response structure:", response);
				setApprovedOpportunities([]);
				return;
			}

			// Filter by approved decision
			const approved = opportunitiesArray.filter((opp: Opportunity) => {
				const isApproved = opp.decision === "approved";
				if (!isApproved) {
					console.log(`⚠️ Opportunity ${opp.id || opp.dbId} has decision="${opp.decision}", not approved`);
				}
				return isApproved;
			});

			console.log("📋 Total opportunities received:", opportunitiesArray.length);
			console.log("📋 Filtered approved opportunities:", approved.length);
			console.log(
				"📋 Approved opportunities:",
				approved.map((o) => ({ id: o.id, name: o.name, decision: o.decision })),
			);
			setApprovedOpportunities(approved);

			if (approved.length === 0) {
				toast.info("No approved opportunities found. Please approve an opportunity first.");
			} else {
				console.log(
					`✅ Successfully loaded ${approved.length} approved opportunity${approved.length !== 1 ? "ies" : ""}`,
				);
			}
		} catch (error: any) {
			console.error("❌ Error loading approved opportunities:", error);
			toast.error(error.message || "Failed to load approved opportunities");
			setApprovedOpportunities([]);
		} finally {
			setIsLoadingOpportunities(false);
		}
	};

	// Load staff members from database
	const loadStaffMembers = async () => {
		try {
			setIsLoadingStaff(true);
			const response = await staffService.getStaffList({ limit: 100 });

			if (response && typeof response === "object") {
				if ("success" in response && (response as any).success) {
					const backendResponse = response as any;
					const staffData = backendResponse.data;
					if (Array.isArray(staffData)) {
						setStaffMembers(staffData);
					}
				} else if (Array.isArray(response)) {
					setStaffMembers(response);
				}
			}
		} catch (error: any) {
			console.error("Error loading staff members:", error);
			toast.error(error.message || "Failed to load staff members");
		} finally {
			setIsLoadingStaff(false);
		}
	};

	// Load departments from database
	const loadDepartments = async () => {
		try {
			setIsLoadingDepartments(true);
			const response = await departmentService.getDepartments();

			console.log("📋 loadDepartments - Full response:", response);

			if (response && typeof response === "object") {
				if ("success" in response && (response as any).success) {
					const backendResponse = response as any;
					const deptData = backendResponse.data;
					console.log("📋 loadDepartments - Extracted data:", deptData);
					console.log("📋 loadDepartments - Is array?", Array.isArray(deptData));

					if (Array.isArray(deptData)) {
						console.log("📋 loadDepartments - Setting departments, count:", deptData.length);
						console.log(
							"📋 loadDepartments - Department names:",
							deptData.map((d: any) => d.name || d.id),
						);
						setDepartments(deptData);
					} else {
						console.warn("📋 loadDepartments - Data is not an array:", typeof deptData, deptData);
					}
				} else if (Array.isArray(response)) {
					console.log("📋 loadDepartments - Response is directly an array, count:", response.length);
					setDepartments(response);
				} else {
					console.warn("📋 loadDepartments - Unexpected response structure:", response);
				}
			} else {
				console.warn("📋 loadDepartments - Invalid response:", response);
			}
		} catch (error: any) {
			console.error("Error loading departments:", error);
			toast.error(error.message || "Failed to load departments");
			setDepartments([]);
		} finally {
			setIsLoadingDepartments(false);
		}
	};

	useEffect(() => {
		// Only load approved opportunities when "From Approved Opportunity" is selected
		if (projectSource === "opportunity") {
			loadApprovedOpportunities();
		}
		loadStaffMembers();
		loadDepartments();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [projectSource]);

	// Debug: Log when departments state changes
	useEffect(() => {
		console.log("📋 Departments state changed:", departments.length, departments);
	}, [departments]);

	// Debug: Log when approved opportunities state changes
	useEffect(() => {
		console.log("📋 Approved opportunities state changed:", approvedOpportunities.length, approvedOpportunities);
	}, [approvedOpportunities]);

	// Auto-fill department from URL params or user's department (for department director)
	useEffect(() => {
		if (departments.length > 0) {
			// First try URL params
			const departmentParam = searchParams.get("department");
			if (departmentParam) {
				const dept = departments.find((d) => d.name === decodeURIComponent(departmentParam));
				if (dept) {
					setFormData((prev) => ({
						...prev,
						department: dept.name || "__none__",
					}));
					return;
				}
			}

			// If no URL param, try user's department
			if (hasDepartment && departmentName) {
				const dept = departments.find((d) => d.name === departmentName);
				if (dept) {
					setFormData((prev) => ({
						...prev,
						department: dept.name || "__none__",
					}));
				}
			}
		}
	}, [departments, searchParams, hasDepartment, departmentName]);

	// Handle opportunity selection - auto-fill form when opportunity is selected
	useEffect(() => {
		if (projectSource === "opportunity" && selectedOpportunityId) {
			const opportunity = approvedOpportunities.find((opp) => {
				const oppId = opp.dbId?.toString() || opp.id || "";
				return oppId === selectedOpportunityId;
			});

			console.log("📋 Opportunity selection - selectedOpportunityId:", selectedOpportunityId);
			console.log("📋 Opportunity selection - found opportunity:", opportunity);
			console.log("📋 Opportunity selection - approvedOpportunities count:", approvedOpportunities.length);

			if (opportunity) {
				console.log("📋 Auto-filling form from opportunity:", opportunity.name);

				// Parse assigned team members from opportunity (only if staff members are loaded)
				let assignedTeamMemberIds: number[] = [];
				let firstAssignedStaff: StaffUser | null = null;

				if (staffMembers.length > 0 && opportunity.assignedTo) {
					// assignedTo is a comma-separated string of emails
					const assignedEmails = opportunity.assignedTo
						.split(",")
						.map((email) => email.trim())
						.filter((email) => email.length > 0);

					// Find staff members by email and get their IDs
					const assignedStaff = staffMembers.filter((staff) => assignedEmails.includes(staff.email));
					assignedTeamMemberIds = assignedStaff.map((staff) => staff.id);

					// Get first assigned staff member for manager
					if (assignedStaff.length > 0) {
						firstAssignedStaff = assignedStaff[0];
					}
				}

				// Map urgency to priority
				const urgencyToPriority: Record<string, string> = {
					not_urgent: "Low",
					urgent: "High",
					very_urgent: "Critical",
					past_due: "Critical",
					low: "Low",
					medium: "Medium",
					high: "High",
					critical: "Critical",
				};
				const priority = urgencyToPriority[opportunity.urgency] || "Medium";

				// Format dates
				const formatDateForInput = (dateString: string | null | undefined): string => {
					if (!dateString) return "";
					try {
						const date = new Date(dateString);
						return date.toISOString().split("T")[0];
					} catch {
						return "";
					}
				};

				// Use expectedCloseDate for endDate, operationDate for startDate if available
				const endDate = formatDateForInput(opportunity.expectedCloseDate);
				const startDate = formatDateForInput(opportunity.operationDate);

				// Set manager from first assigned staff member
				const manager = firstAssignedStaff ? `${firstAssignedStaff.firstName} ${firstAssignedStaff.lastName}` : "";

				// Use country as location if available
				const location = opportunity.country || "";

				setFormData((prev) => ({
					...prev,
					name: opportunity.name || "", // Auto-fill project name with opportunity name
					client: opportunity.client || "",
					department: opportunity.department || "__none__",
					description: opportunity.description || "",
					budget: opportunity.value?.toString() || "",
					priority: priority,
					startDate: startDate,
					endDate: endDate,
					manager: manager,
					location: location,
					selectedTeam: assignedTeamMemberIds,
				}));

				// Show success message
				toast.success(`Project form filled from opportunity: ${opportunity.name || "Selected opportunity"}`);
			} else {
				console.warn("📋 Opportunity not found for ID:", selectedOpportunityId);
				console.warn(
					"📋 Available opportunities:",
					approvedOpportunities.map((o) => ({ id: o.id, dbId: o.dbId })),
				);
			}
		} else if (projectSource === "new") {
			setFormData((prev) => ({
				...prev,
				name: "",
				client: "",
				department: "__none__",
				description: "",
				budget: "",
				priority: "Medium",
				startDate: "",
				endDate: "",
				manager: "",
				location: "",
				selectedTeam: [],
			}));
			setSelectedOpportunityId("");
		}
		// Remove staffMembers dependency - we'll process team members when they're available
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [projectSource, selectedOpportunityId, approvedOpportunities]);

	const handleInputChange = (field: string, value: string) => {
		setFormData((prev) => ({ ...prev, [field]: value }));
	};

	const handleTeamToggle = (memberId: number) => {
		setFormData((prev) => ({
			...prev,
			selectedTeam: prev.selectedTeam.includes(memberId)
				? prev.selectedTeam.filter((id) => id !== memberId)
				: [...prev.selectedTeam, memberId],
		}));
	};

	const addMilestone = () => {
		if (newMilestone.name && newMilestone.date) {
			setFormData((prev) => ({
				...prev,
				milestones: [...prev.milestones, newMilestone],
			}));
			setNewMilestone({ name: "", date: "", description: "" });
		}
	};

	const removeMilestone = (index: number) => {
		setFormData((prev) => ({
			...prev,
			milestones: prev.milestones.filter((_, i) => i !== index),
		}));
	};

	// File handling functions
	const convertFileToBase64 = (file: File): Promise<string> => {
		return new Promise((resolve, reject) => {
			const reader = new FileReader();
			reader.onload = () => {
				if (reader.result === null || reader.result === undefined) {
					reject(new Error("FileReader result is null or undefined"));
					return;
				}
				// readAsDataURL always returns a string, but we'll ensure it's a string
				const result = typeof reader.result === "string" ? reader.result : String(reader.result);
				if (!result || result.length === 0) {
					reject(new Error("Failed to read file data"));
					return;
				}
				resolve(result);
			};
			reader.onerror = (error) => reject(error);
			reader.readAsDataURL(file);
		});
	};

	const handleFileSelect = async (files: FileList | null) => {
		if (!files || files.length === 0) return;

		const maxSize = 200 * 1024 * 1024; // 200MB
		const newFiles: Array<{ id: string; name: string; file: File; base64?: string; size: number; type: string }> = [];

		for (let i = 0; i < files.length; i++) {
			const file = files[i];

			// Check file size (validate BEFORE processing)
			if (file.size > maxSize) {
				toast.error(`File "${file.name}" exceeds 200MB limit. Current size: ${(file.size / 1024 / 1024).toFixed(2)}MB`);
				continue;
			}

			// Show loading message for large files (>10MB)
			if (file.size > 10 * 1024 * 1024) {
				toast.info(
					`Processing large file "${file.name}" (${(file.size / 1024 / 1024).toFixed(2)}MB). This may take a moment...`,
					{
						duration: 5000,
					},
				);
			}

			// Convert to base64
			try {
				const base64 = await convertFileToBase64(file);

				// Ensure base64 is a string
				if (typeof base64 !== "string") {
					toast.error(`Failed to process file "${file.name}": Invalid data format`);
					continue;
				}

				// Extract base64 data (remove data URL prefix)
				const base64Data = base64.includes(",") ? base64.split(",")[1] : base64;

				// Ensure base64Data is a string
				if (typeof base64Data !== "string" || base64Data.length === 0) {
					toast.error(`Failed to process file "${file.name}": Invalid base64 data`);
					continue;
				}

				// Double-check the base64 size (should not exceed ~267MB for 200MB file)
				// MySQL max_allowed_packet is 300MB, so we add a safety margin
				const maxBase64Size = 300 * 1024 * 1024; // 300MB max
				if (base64Data.length > maxBase64Size) {
					toast.error(
						`File "${file.name}" is too large after encoding (${(base64Data.length / 1024 / 1024).toFixed(2)}MB). Please upload a smaller file.`,
					);
					continue;
				}

				newFiles.push({
					id: `${Date.now()}-${i}`,
					name: file.name || "Untitled file",
					file,
					base64: typeof base64Data === "string" ? base64Data : "", // Store only the base64 data without prefix
					size: typeof file.size === "number" ? file.size : 0,
					type: file.type || "application/octet-stream",
				});

				// Show success message for large files
				if (file.size > 10 * 1024 * 1024) {
					toast.success(`File "${file.name}" processed successfully`, {
						duration: 3000,
					});
				}
			} catch (error) {
				console.error(`Error converting file ${file.name}:`, error);
				toast.error(
					`Failed to process file "${file.name}". ${error instanceof Error ? error.message : "Please try again."}`,
				);
			}
		}

		if (newFiles.length > 0) {
			setFormData((prev) => ({
				...prev,
				documents: [...prev.documents, ...newFiles],
			}));
			// Only show generic success message if we didn't already show individual success messages
			const hasLargeFiles = newFiles.some((f) => f.size > 10 * 1024 * 1024);
			if (!hasLargeFiles) {
				toast.success(`${newFiles.length} file${newFiles.length !== 1 ? "s" : ""} added`);
			}
		}
	};

	const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		handleFileSelect(e.target.files);
		// Reset input to allow selecting the same file again
		e.target.value = "";
	};

	const removeDocument = (id: string) => {
		setFormData((prev) => ({
			...prev,
			documents: prev.documents.filter((doc) => doc.id !== id),
		}));
	};

	// Drag and drop handlers
	const handleDragEnter = (e: React.DragEvent) => {
		e.preventDefault();
		e.stopPropagation();
		setIsDragging(true);
	};

	const handleDragLeave = (e: React.DragEvent) => {
		e.preventDefault();
		e.stopPropagation();
		setIsDragging(false);
	};

	const handleDragOver = (e: React.DragEvent) => {
		e.preventDefault();
		e.stopPropagation();
	};

	const handleDrop = (e: React.DragEvent) => {
		e.preventDefault();
		e.stopPropagation();
		setIsDragging(false);

		const files = e.dataTransfer.files;
		if (files && files.length > 0) {
			handleFileSelect(files);
		}
	};

	const formatFileSize = (bytes: number | undefined | null): string => {
		if (!bytes || bytes === 0 || typeof bytes !== "number" || isNaN(bytes)) return "0 Bytes";
		const k = 1024;
		const sizes = ["Bytes", "KB", "MB", "GB"];
		const i = Math.floor(Math.log(bytes) / Math.log(k));
		return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
	};

	const getFileIcon = (type: string | undefined | null): string => {
		if (!type || typeof type !== "string") return "solar:file-bold-duotone";
		if (type.startsWith("image/")) return "solar:gallery-bold-duotone";
		if (type.includes("pdf")) return "solar:file-text-bold-duotone";
		if (type.includes("word") || type.includes("document")) return "solar:document-text-bold-duotone";
		if (type.includes("excel") || type.includes("spreadsheet")) return "solar:table-bold-duotone";
		if (type.includes("zip") || type.includes("rar")) return "solar:archive-bold-duotone";
		return "solar:file-bold-duotone";
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		if (!formData.name || !formData.client || !formData.manager || !formData.startDate || !formData.endDate) {
			toast.error("Please fill in all required fields");
			return;
		}

		if (new Date(formData.startDate) > new Date(formData.endDate)) {
			toast.error("Start date must be before end date");
			return;
		}

		try {
			setIsSubmitting(true);

			const projectData: CreateProjectRequest = {
				name: formData.name,
				client: formData.client,
				department: formData.department && formData.department !== "__none__" ? formData.department : undefined,
				manager: formData.manager,
				startDate: formData.startDate,
				endDate: formData.endDate,
				budget: formData.budget ? parseFloat(formData.budget) : 0,
				priority: formData.priority.toLowerCase() as "low" | "medium" | "high" | "critical",
				description: formData.description || undefined,
				location: formData.location || undefined,
				teamSize: formData.selectedTeam.length,
				status: "planning",
				progress: 0,
			};

			const response = await projectService.createProject(projectData);

			if (response.success) {
				// Save initial documents if any
				if (formData.documents.length > 0 && response.data?.dbId) {
					try {
						const documentPromises = formData.documents.map(async (doc) => {
							// Ensure all values are properly typed and have defaults
							const docSize = typeof doc.size === "number" && !isNaN(doc.size) ? doc.size : 0;
							const docType = typeof doc.type === "string" ? doc.type : "application/octet-stream";
							const docName = typeof doc.name === "string" ? doc.name : "Untitled file";
							const docBase64 = typeof doc.base64 === "string" ? doc.base64 : "";

							const documentData: CreateDocumentRequest = {
								projectId: response.data.dbId,
								name: docName,
								fileType: docType,
								fileSize: `${(docSize / 1024 / 1024).toFixed(2)} MB`,
								fileData: docBase64,
								permissions: "view_only",
								status: "active",
								uploadDate: new Date().toISOString().split("T")[0],
							};

							return documentService.createDocument(documentData);
						});

						await Promise.all(documentPromises);
						toast.success(
							`${formData.documents.length} document${formData.documents.length !== 1 ? "s" : ""} uploaded successfully`,
						);
					} catch (docError: any) {
						console.error("Error uploading documents:", docError);
						toast.warning("Project created, but some documents failed to upload. You can upload them later.");
					}
				}

				toast.success(response.message || "Project created successfully");
				// Navigate based on where the user came from
				if (window.location.pathname.includes("/department-director")) {
					navigate("/department-director/projects");
				} else {
					navigate("/projects");
				}
			} else {
				toast.error(response.message || "Failed to create project");
			}
		} catch (error: any) {
			console.error("Error creating project:", error);
			toast.error(error.message || "Failed to create project");
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<Title as="h1" className="text-3xl font-bold">
						Create New Project
					</Title>
					<Text className="text-muted-foreground">Set up a new construction or infrastructure project</Text>
				</div>
				<Button
					variant="outline"
					className="flex items-center gap-2"
					onClick={() => {
						// Navigate based on where the user came from
						if (window.location.pathname.includes("/department-director")) {
							navigate("/department-director/projects");
						} else {
							navigate("/projects");
						}
					}}
				>
					<Icon icon="solar:arrow-left-bold-duotone" size={20} />
					Back to Projects
				</Button>
			</div>

			<form onSubmit={handleSubmit} className="space-y-6">
				{/* Project Source Selection */}
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2">
							<Icon icon="solar:target-bold-duotone" size={20} />
							Project Source
						</CardTitle>
					</CardHeader>
					<CardContent className="space-y-4">
						<div className="flex gap-4">
							<Button
								type="button"
								variant={projectSource === "opportunity" ? "default" : "outline"}
								onClick={() => {
									setProjectSource("opportunity");
									// Load opportunities immediately when button is clicked
									loadApprovedOpportunities();
								}}
								className="flex items-center gap-2"
							>
								<Icon icon="solar:check-circle-bold-duotone" size={16} />
								From Approved Opportunity
							</Button>
							<Button
								type="button"
								variant={projectSource === "new" ? "default" : "outline"}
								onClick={() => {
									setProjectSource("new");
									setSelectedOpportunityId("");
								}}
								className="flex items-center gap-2"
							>
								<Icon icon="solar:add-circle-bold-duotone" size={16} />
								New Project
							</Button>
						</div>

						{projectSource === "opportunity" && (
							<div className="space-y-2">
								<Label htmlFor="opportunity">Select Approved Opportunity *</Label>
								<Select
									value={selectedOpportunityId}
									onValueChange={setSelectedOpportunityId}
									disabled={isLoadingOpportunities}
								>
									<SelectTrigger id="opportunity">
										<SelectValue
											placeholder={
												isLoadingOpportunities ? "Loading opportunities..." : "Select an approved opportunity"
											}
										/>
									</SelectTrigger>
									<SelectContent>
										{isLoadingOpportunities ? (
											<SelectItem value="__loading__" disabled>
												Loading opportunities...
											</SelectItem>
										) : approvedOpportunities.length === 0 ? (
											<SelectItem value="__no_opportunities__" disabled>
												No approved opportunities available
											</SelectItem>
										) : (
											approvedOpportunities.map((opp) => {
												// Use dbId if available, otherwise use id (opportunity_id string)
												const oppValue = opp.dbId?.toString() || opp.id || "";
												return (
													<SelectItem key={oppValue} value={oppValue}>
														<div className="flex flex-col">
															<span className="font-medium">{opp.name || "Unnamed Opportunity"}</span>
															<span className="text-xs text-muted-foreground">
																{opp.client || "No Client"} • {opp.id || opp.dbId || "N/A"}
															</span>
														</div>
													</SelectItem>
												);
											})
										)}
									</SelectContent>
								</Select>
								{selectedOpportunityId &&
									(() => {
										const selectedOpp = approvedOpportunities.find(
											(opp) => opp.id === selectedOpportunityId || opp.dbId?.toString() === selectedOpportunityId,
										);
										return selectedOpp ? (
											<div className="p-4 bg-primary/5 border border-primary/20 rounded-lg space-y-2">
												<div className="flex items-start gap-2">
													<Icon
														icon="solar:info-circle-bold-duotone"
														className="h-5 w-5 text-primary flex-shrink-0 mt-0.5"
													/>
													<div className="flex-1 space-y-1">
														<Text className="text-sm font-semibold text-primary">
															Selected Opportunity:{" "}
															{typeof selectedOpp.name === "string" ? selectedOpp.name : "Unknown"}
														</Text>
														<Text className="text-xs text-muted-foreground">
															Project form has been automatically filled with details from this opportunity. You can
															modify any field as needed.
														</Text>
														<div className="grid grid-cols-2 gap-2 mt-2 text-xs">
															<div>
																<span className="font-medium">Client:</span>{" "}
																{typeof selectedOpp.client === "string" ? selectedOpp.client : "N/A"}
															</div>
															<div>
																<span className="font-medium">Value:</span>{" "}
																{selectedOpp.value && typeof selectedOpp.value === "number"
																	? `$${selectedOpp.value.toLocaleString()}`
																	: "N/A"}
															</div>
															<div>
																<span className="font-medium">Department:</span>{" "}
																{typeof selectedOpp.department === "string" ? selectedOpp.department : "N/A"}
															</div>
															<div>
																<span className="font-medium">Urgency:</span>{" "}
																{selectedOpp.urgency && typeof selectedOpp.urgency === "string"
																	? selectedOpp.urgency.charAt(0).toUpperCase() + selectedOpp.urgency.slice(1)
																	: "N/A"}
															</div>
														</div>
													</div>
												</div>
											</div>
										) : null;
									})()}
							</div>
						)}
					</CardContent>
				</Card>

				{/* Basic Information */}
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2">
							<Icon icon="solar:info-circle-bold-duotone" size={20} />
							Basic Information
						</CardTitle>
					</CardHeader>
					<CardContent className="space-y-4">
						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label htmlFor="name">Project Name *</Label>
								<Input
									id="name"
									placeholder="Enter project name"
									value={formData.name}
									onChange={(e) => handleInputChange("name", e.target.value)}
									required
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="client">Client / Stakeholder *</Label>
								<Input
									id="client"
									placeholder="Enter client name"
									value={formData.client}
									onChange={(e) => handleInputChange("client", e.target.value)}
									required
								/>
							</div>
						</div>

						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label htmlFor="department">Department</Label>
								<Select
									value={formData.department || "__none__"}
									onValueChange={(value) => handleInputChange("department", value)}
									disabled={isLoadingDepartments}
								>
									<SelectTrigger id="department">
										<SelectValue
											placeholder={isLoadingDepartments ? "Loading departments..." : "Select department (optional)"}
										/>
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="__none__">None</SelectItem>
										{isLoadingDepartments ? (
											<SelectItem value="__loading__" disabled>
												Loading departments...
											</SelectItem>
										) : departments.length === 0 ? (
											<SelectItem value="__no_departments__" disabled>
												No departments available
											</SelectItem>
										) : (
											departments.map((dept) => {
												const deptId = dept.id || (dept as any).dbId || Math.random();
												const deptName = dept.name || "Unknown Department";
												return (
													<SelectItem key={deptId} value={deptName}>
														{deptName}
													</SelectItem>
												);
											})
										)}
									</SelectContent>
								</Select>
							</div>
						</div>

						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label htmlFor="manager">Project Manager *</Label>
								<Select value={formData.manager} onValueChange={(value) => handleInputChange("manager", value)}>
									<SelectTrigger>
										<SelectValue placeholder="Select project manager" />
									</SelectTrigger>
									<SelectContent>
										{isLoadingStaff ? (
											<SelectItem value="__loading__" disabled>
												Loading staff...
											</SelectItem>
										) : staffMembers.length === 0 ? (
											<SelectItem value="__no_staff__" disabled>
												No staff members available
											</SelectItem>
										) : (
											staffMembers
												.filter((staff) => staff.status === "active")
												.map((staff) => (
													<SelectItem key={staff.id} value={`${staff.firstName} ${staff.lastName}`}>
														{staff.firstName} {staff.lastName} {staff.position ? `(${staff.position})` : ""}
													</SelectItem>
												))
										)}
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-2">
								<Label htmlFor="priority">Priority</Label>
								<Select value={formData.priority} onValueChange={(value) => handleInputChange("priority", value)}>
									<SelectTrigger>
										<SelectValue placeholder="Select priority" />
									</SelectTrigger>
									<SelectContent>
										{priorityOptions.map((priority) => (
											<SelectItem key={priority} value={priority}>
												{priority}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
						</div>

						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label htmlFor="startDate">
									Start Date *
									{projectSource === "opportunity" && selectedOpportunityId && formData.startDate && (
										<Badge variant="outline" className="ml-2 text-xs">
											Auto-filled
										</Badge>
									)}
								</Label>
								<Input
									id="startDate"
									type="date"
									value={formData.startDate}
									onChange={(e) => handleInputChange("startDate", e.target.value)}
									required
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="endDate">
									End Date *
									{projectSource === "opportunity" && selectedOpportunityId && formData.endDate && (
										<Badge variant="outline" className="ml-2 text-xs">
											Auto-filled
										</Badge>
									)}
								</Label>
								<Input
									id="endDate"
									type="date"
									value={formData.endDate}
									onChange={(e) => handleInputChange("endDate", e.target.value)}
									required
								/>
							</div>
						</div>

						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label htmlFor="budget">Budget (Optional)</Label>
								<Input
									id="budget"
									type="number"
									placeholder="Enter budget amount"
									value={formData.budget}
									onChange={(e) => handleInputChange("budget", e.target.value)}
									min="0"
									step="0.01"
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="location">Location (Optional)</Label>
								<Input
									id="location"
									placeholder="Enter project location"
									value={formData.location}
									onChange={(e) => handleInputChange("location", e.target.value)}
								/>
							</div>
						</div>

						<div className="space-y-2">
							<Label htmlFor="description">Description / Objectives</Label>
							<Textarea
								id="description"
								placeholder="Describe the project objectives and scope..."
								value={formData.description}
								onChange={(e) => handleInputChange("description", e.target.value)}
								rows={4}
							/>
						</div>
					</CardContent>
				</Card>

				{/* Team Assignment */}
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2">
							<Icon icon="solar:users-group-rounded-bold-duotone" size={20} />
							Assign Team Members
						</CardTitle>
					</CardHeader>
					<CardContent>
						{projectSource === "opportunity" && selectedOpportunityId && formData.selectedTeam.length > 0 && (
							<div className="mb-4 p-3 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg">
								<Text className="text-sm text-blue-900 dark:text-blue-100">
									<Icon icon="solar:info-circle-bold-duotone" className="inline mr-2 h-4 w-4" />
									<strong>Auto-selected:</strong> {formData.selectedTeam.length} team member
									{formData.selectedTeam.length !== 1 ? "s" : ""} from the selected opportunity. You can modify the
									selection as needed.
								</Text>
							</div>
						)}
						{isLoadingStaff ? (
							<div className="flex items-center justify-center py-8">
								<Icon icon="solar:loading-bold-duotone" className="h-8 w-8 animate-spin" />
							</div>
						) : staffMembers.length === 0 ? (
							<div className="text-center py-8">
								<Text className="text-muted-foreground">No staff members available</Text>
							</div>
						) : (
							<>
								<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
									{staffMembers
										.filter((staff) => staff.status === "active")
										.map((member) => {
											const isSelected = formData.selectedTeam.includes(member.id);
											return (
												<div
													key={member.id}
													className={`p-4 border rounded-lg cursor-pointer transition-colors ${
														isSelected ? "border-primary bg-primary/10" : "border-gray-200 hover:border-gray-300"
													}`}
													onClick={() => handleTeamToggle(member.id)}
												>
													<div className="flex items-center gap-3">
														<div
															className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
																isSelected ? "border-primary bg-primary" : "border-gray-300"
															}`}
														>
															{isSelected && (
																<Icon icon="solar:check-bold-duotone" size={12} className="text-primary-foreground" />
															)}
														</div>
														<Avatar className="h-10 w-10">
															<AvatarImage src={member.profileImage || member.avatar} />
															<AvatarFallback>
																{member.firstName?.[0] || ""}
																{member.lastName?.[0] || ""}
															</AvatarFallback>
														</Avatar>
														<div className="flex-1">
															<Text className="font-medium">
																{member.firstName} {member.lastName}
															</Text>
															<Text variant="body2" className="text-muted-foreground">
																{member.position || member.role}
															</Text>
															{member.departmentName && (
																<Badge variant="outline" className="text-xs mt-1">
																	{member.departmentName}
																</Badge>
															)}
														</div>
													</div>
												</div>
											);
										})}
								</div>
								<Text variant="body2" className="text-muted-foreground mt-4">
									{formData.selectedTeam.length} team member{formData.selectedTeam.length !== 1 ? "s" : ""} selected
								</Text>
							</>
						)}
					</CardContent>
				</Card>

				{/* Milestones */}
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2">
							<Icon icon="solar:flag-bold-duotone" size={20} />
							Project Milestones
						</CardTitle>
					</CardHeader>
					<CardContent className="space-y-4">
						{/* Add New Milestone */}
						<div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 border rounded-lg">
							<div className="space-y-2">
								<Label htmlFor="milestoneName">Milestone Name</Label>
								<Input
									id="milestoneName"
									placeholder="e.g., Foundation Complete"
									value={newMilestone.name}
									onChange={(e) => setNewMilestone((prev) => ({ ...prev, name: e.target.value }))}
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="milestoneDate">Target Date</Label>
								<Input
									id="milestoneDate"
									type="date"
									value={newMilestone.date}
									onChange={(e) => setNewMilestone((prev) => ({ ...prev, date: e.target.value }))}
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="milestoneDesc">Description</Label>
								<Input
									id="milestoneDesc"
									placeholder="Brief description"
									value={newMilestone.description}
									onChange={(e) => setNewMilestone((prev) => ({ ...prev, description: e.target.value }))}
								/>
							</div>
						</div>
						<Button type="button" onClick={addMilestone} className="flex items-center gap-2">
							<Icon icon="solar:add-circle-bold-duotone" size={16} />
							Add Milestone
						</Button>

						{/* Existing Milestones */}
						{formData.milestones.length > 0 && (
							<div className="space-y-2">
								<Text className="font-semibold">Added Milestones:</Text>
								{formData.milestones.map((milestone, index) => (
									<div key={index} className="flex items-center justify-between p-3 border rounded-lg">
										<div className="flex-1">
											<Text className="font-medium">{milestone.name}</Text>
											<Text variant="body2" className="text-muted-foreground">
												{milestone.date} • {milestone.description}
											</Text>
										</div>
										<Button type="button" variant="ghost" size="sm" onClick={() => removeMilestone(index)}>
											<Icon icon="solar:trash-bin-trash-bold-duotone" size={16} />
										</Button>
									</div>
								))}
							</div>
						)}
					</CardContent>
				</Card>

				{/* Document Upload */}
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2">
							<Icon icon="solar:document-bold-duotone" size={20} />
							Initial Documents (Optional)
						</CardTitle>
					</CardHeader>
					<CardContent className="space-y-4">
						{/* File Input (Hidden) */}
						<input
							ref={fileInputRef}
							type="file"
							multiple
							className="hidden"
							onChange={handleFileInputChange}
							accept="*/*"
						/>

						{/* Drop Zone */}
						<div
							onDragEnter={handleDragEnter}
							onDragOver={handleDragOver}
							onDragLeave={handleDragLeave}
							onDrop={handleDrop}
							onClick={() => {
								if (fileInputRef.current) {
									fileInputRef.current.click();
								}
							}}
							className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
								isDragging
									? "border-primary bg-primary/10"
									: "border-gray-300 hover:border-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900"
							}`}
						>
							<Icon
								icon={isDragging ? "solar:cloud-storage-bold-duotone" : "solar:cloud-upload-bold-duotone"}
								size={48}
								className={`mx-auto mb-4 ${isDragging ? "text-primary" : "text-gray-400"}`}
							/>
							<Text className="font-semibold mb-2">{isDragging ? "Drop files here" : "Upload Project Documents"}</Text>
							<Text variant="body2" className="text-muted-foreground mb-4">
								Drag and drop files here, or click to select files
							</Text>
							<Button
								type="button"
								variant="outline"
								onClick={(e) => {
									e.stopPropagation();
									if (fileInputRef.current) {
										fileInputRef.current.click();
									}
								}}
							>
								<Icon icon="solar:folder-open-bold-duotone" size={16} className="mr-2" />
								Choose Files
							</Button>
							<Text variant="body2" className="text-muted-foreground mt-2">
								Supports any file type (Max 200MB per file)
							</Text>
						</div>

						{/* Uploaded Files List */}
						{formData.documents.length > 0 && (
							<div className="space-y-2">
								<Text className="font-semibold">Uploaded Files ({formData.documents.length}):</Text>
								<div className="space-y-2">
									{formData.documents.map((doc) => (
										<div
											key={doc.id}
											className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
										>
											<div className="flex items-center gap-3 flex-1 min-w-0">
												<Icon icon={getFileIcon(doc.type)} size={24} className="text-primary flex-shrink-0" />
												<div className="flex-1 min-w-0">
													<Text className="font-medium truncate">{doc.name || "Untitled file"}</Text>
													<Text variant="body2" className="text-muted-foreground">
														{formatFileSize(typeof doc.size === "number" ? doc.size : 0)} •{" "}
														{typeof doc.type === "string" ? doc.type : "Unknown type"}
													</Text>
												</div>
											</div>
											<Button
												type="button"
												variant="ghost"
												size="sm"
												onClick={() => removeDocument(doc.id)}
												className="flex-shrink-0"
											>
												<Icon icon="solar:trash-bin-trash-bold-duotone" size={16} />
											</Button>
										</div>
									))}
								</div>
							</div>
						)}
					</CardContent>
				</Card>

				{/* Submit Buttons */}
				<div className="flex items-center justify-end gap-4">
					<Button
						type="button"
						variant="outline"
						onClick={() => {
							// Navigate based on where the user came from
							if (window.location.pathname.includes("/department-director")) {
								navigate("/department-director/projects");
							} else {
								navigate("/projects");
							}
						}}
					>
						Cancel
					</Button>
					<Button type="submit" className="flex items-center gap-2" disabled={isSubmitting}>
						{isSubmitting ? (
							<>
								<Icon icon="solar:loading-bold-duotone" className="h-4 w-4 animate-spin" />
								Creating...
							</>
						) : (
							<>
								<Icon icon="solar:check-circle-bold-duotone" size={16} />
								Create Project
							</>
						)}
					</Button>
				</div>
			</form>
		</div>
	);
}
