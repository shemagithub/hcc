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
import { toast } from "sonner";
import opportunityService, { type Opportunity as OpportunityType } from "@/api/services/opportunityService";
import staffService, { type StaffUser } from "@/api/services/staffService";
import { useCurrencyFormat } from "@/hooks/use-currency-format";
import { ScrollArea } from "@/ui/scroll-area";
import { useControlPanelContext, getCollaborationPath } from "@/hooks/use-control-panel-context";
import { useStaffInfo } from "@/store/staffStore";
import CountrySelect, { CountryDisplay } from "@/components/country-select";
import {
	OPPORTUNITY_DECISIONS,
	OPPORTUNITY_URGENCY_LEVELS,
	getDecisionBadgeVariant,
	getDecisionLabel,
	getUrgencyBadgeVariant,
	getUrgencyLabel,
} from "@/constants/opportunity-options";

type Opportunity = OpportunityType;

export default function OpportunityDetailsPage() {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const [searchParams, setSearchParams] = useSearchParams();
	const { formatCurrency } = useCurrencyFormat();
	const controlPanel = useControlPanelContext();

	const [opportunity, setOpportunity] = useState<Opportunity | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [isUpdating, setIsUpdating] = useState(false);
	const [activeTab, setActiveTab] = useState<string>(searchParams.get("tab") || "view");
	const [updateForm, setUpdateForm] = useState<Partial<Opportunity>>({});
	const [staffMembers, setStaffMembers] = useState<StaffUser[]>([]);
	const [isLoadingStaff, setIsLoadingStaff] = useState(false);
	const [assignedToArray, setAssignedToArray] = useState<string[]>([]);
	const staffInfo = useStaffInfo();
	const currentUserEmail = staffInfo.email || "";

	useEffect(() => {
		if (id) {
			fetchOpportunity();
		}
		loadStaffMembers();
	}, [id]);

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
		} finally {
			setIsLoadingStaff(false);
		}
	};

	useEffect(() => {
		const tab = searchParams.get("tab") || "view";
		setActiveTab(tab);
	}, [searchParams]);

	const fetchOpportunity = async () => {
		if (!id) return;

		setIsLoading(true);
		try {
			const response = await opportunityService.getOpportunityById(id);
			// API response structure: { success: true, data: Opportunity }
			// apiClient already extracts response.data, so response is the backend response object
			const opportunityData = response?.data || response;

			if (opportunityData && (opportunityData.id || opportunityData.opportunityId)) {
				setOpportunity(opportunityData);
				setUpdateForm(opportunityData);

				// Parse assignedTo string to array for multi-select
				if (opportunityData.assignedTo) {
					const assignedArray = opportunityData.assignedTo
						.split(",")
						.map((email) => email.trim())
						.filter(Boolean);
					setAssignedToArray(assignedArray);
				} else {
					setAssignedToArray([]);
				}
			} else {
				console.error("Invalid opportunity data:", response);
				toast.error("Opportunity not found or invalid data format");
				navigate("/projects/opportunities");
			}
		} catch (error: any) {
			console.error("Error fetching opportunity:", error);
			const errorMessage = error.response?.data?.message || error.message || "Failed to load opportunity";
			toast.error(errorMessage);
			// Don't navigate away immediately - let user see the error
			setTimeout(() => {
				navigate("/projects/opportunities");
			}, 2000);
		} finally {
			setIsLoading(false);
		}
	};

	const handleTabChange = (value: string) => {
		setActiveTab(value);
		setSearchParams({ tab: value });
	};

	const handleUpdate = async () => {
		if (!opportunity || !id) return;

		setIsUpdating(true);
		try {
			const idToUse = opportunity.dbId || opportunity.id || id;
			const updateData: any = { ...updateForm };

			// Convert assignedTo array to comma-separated string
			if (assignedToArray.length > 0) {
				updateData.assignedTo = assignedToArray.join(",");
			} else {
				updateData.assignedTo = undefined;
			}

			// Remove fields that shouldn't be updated
			delete updateData.id;
			delete updateData.dbId;
			delete updateData.createdAt;
			delete updateData.updatedAt;

			const response = await opportunityService.updateOpportunity(idToUse, updateData);

			toast.success(response?.message || "Opportunity updated successfully");
			await fetchOpportunity(); // Refresh data
			setActiveTab("view");
			setSearchParams({ tab: "view" });
		} catch (error: any) {
			console.error("Error updating opportunity:", error);
			toast.error(error.message || "Failed to update opportunity");
		} finally {
			setIsUpdating(false);
		}
	};

	// Helper function to detect file type from Base64 data
	const detectFileTypeFromBase64 = (base64Data: string): { mimeType: string; extension: string } => {
		// Check if it's already a data URL
		if (base64Data.startsWith("data:")) {
			const mimeMatch = base64Data.match(/data:([^;]+)/);
			const mimeType = mimeMatch ? mimeMatch[1] : "application/octet-stream";
			const extension = mimeType.split("/")[1]?.split(";")[0] || "bin";
			return { mimeType, extension };
		}

		// Try to detect from Base64 signature (magic bytes)
		const base64Start = base64Data.substring(0, 100);
		const binaryString = atob(base64Start);
		const bytes = new Uint8Array(binaryString.length);
		for (let i = 0; i < binaryString.length; i++) {
			bytes[i] = binaryString.charCodeAt(i);
		}

		// PDF signature: %PDF
		if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
			return { mimeType: "application/pdf", extension: "pdf" };
		}
		// PNG signature
		if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
			return { mimeType: "image/png", extension: "png" };
		}
		// JPEG signature
		if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
			return { mimeType: "image/jpeg", extension: "jpg" };
		}
		// GIF signature
		if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) {
			return { mimeType: "image/gif", extension: "gif" };
		}
		// ZIP (DOCX/XLSX are ZIP files)
		if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
			return { mimeType: "application/zip", extension: "zip" };
		}

		// Default to PDF if unknown
		return { mimeType: "application/pdf", extension: "pdf" };
	};

	// Helper function to extract filename from document data
	const getFileNameFromDocument = (fileData: string, defaultName: string): string => {
		if (!fileData) return defaultName;

		// If it's a data URL, try to extract filename
		if (fileData.startsWith("data:")) {
			// Check for filename in data URL (rare but possible)
			const filenameMatch = fileData.match(/filename=([^;]+)/);
			if (filenameMatch) {
				return decodeURIComponent(filenameMatch[1]);
			}
			// Otherwise use default with detected extension
			const { extension } = detectFileTypeFromBase64(fileData);
			return `${defaultName}.${extension}`;
		}

		// If it's a URL, extract filename
		if (fileData.includes("/")) {
			const fileName = fileData.split("/").pop()?.split("?")[0];
			if (fileName && fileName.length < 200) {
				return fileName;
			}
		}

		// If it's Base64 without prefix, use default with detected extension
		if (fileData.length > 100 && !fileData.startsWith("http")) {
			const { extension } = detectFileTypeFromBase64(fileData);
			return `${defaultName}.${extension}`;
		}

		return defaultName;
	};

	const handleViewFile = (fileData: string, documentType: "winProbability" | "supporting" = "winProbability") => {
		if (!fileData) {
			toast.error("No file data available");
			return;
		}

		// Detect file type
		const { mimeType, extension } = detectFileTypeFromBase64(fileData);

		// Prepare file data for viewing
		let processedFileData = fileData;
		if (!fileData.startsWith("data:") && fileData.length > 100 && !fileData.startsWith("http")) {
			// Base64 without prefix, add it
			processedFileData = `data:${mimeType};base64,${fileData}`;
		}

		// Generate filename
		const defaultName = documentType === "winProbability" ? "win-probability-document" : "supporting-document";
		const fileName = getFileNameFromDocument(fileData, defaultName);

		// Encode and navigate
		const encodedUrl = encodeURIComponent(processedFileData);
		const encodedName = encodeURIComponent(fileName);
		const encodedType = encodeURIComponent(mimeType);

		navigate(
			`/projects/opportunities/document-viewer/${id || "view"}?url=${encodedUrl}&name=${encodedName}&type=${encodedType}`,
		);
	};

	const handleDownloadFile = (fileData: string, documentType: "winProbability" | "supporting" = "winProbability") => {
		if (!fileData) {
			toast.error("No file data available");
			return;
		}

		try {
			// Detect file type
			const { mimeType, extension } = detectFileTypeFromBase64(fileData);

			// Prepare file data
			let blob: Blob;
			let fileName: string;

			if (fileData.startsWith("data:")) {
				// Data URL - convert to blob
				const response = fetch(fileData);
				response
					.then((res) => res.blob())
					.then((blobData) => {
						const defaultName = documentType === "winProbability" ? "win-probability-document" : "supporting-document";
						fileName = getFileNameFromDocument(fileData, defaultName);

						const url = URL.createObjectURL(blobData);
						const link = document.createElement("a");
						link.href = url;
						link.download = fileName;
						document.body.appendChild(link);
						link.click();
						document.body.removeChild(link);
						URL.revokeObjectURL(url);
						toast.success(`Downloading ${fileName}...`);
					})
					.catch(() => {
						// Fallback: try direct download
						const link = document.createElement("a");
						link.href = fileData;
						const defaultName = documentType === "winProbability" ? "win-probability-document" : "supporting-document";
						link.download = getFileNameFromDocument(fileData, defaultName);
						document.body.appendChild(link);
						link.click();
						document.body.removeChild(link);
						toast.success("Download started");
					});
			} else if (fileData.length > 100 && !fileData.startsWith("http")) {
				// Base64 without prefix - convert to blob
				try {
					const base64Data = fileData;
					const binaryString = atob(base64Data);
					const bytes = new Uint8Array(binaryString.length);
					for (let i = 0; i < binaryString.length; i++) {
						bytes[i] = binaryString.charCodeAt(i);
					}
					blob = new Blob([bytes], { type: mimeType });

					const defaultName = documentType === "winProbability" ? "win-probability-document" : "supporting-document";
					fileName = `${defaultName}.${extension}`;

					const url = URL.createObjectURL(blob);
					const link = document.createElement("a");
					link.href = url;
					link.download = fileName;
					document.body.appendChild(link);
					link.click();
					document.body.removeChild(link);
					URL.revokeObjectURL(url);
					toast.success(`Downloading ${fileName}...`);
				} catch (error) {
					console.error("Error processing Base64:", error);
					toast.error("Failed to process file for download");
				}
			} else {
				// Regular URL
				const link = document.createElement("a");
				link.href = fileData.startsWith("http") ? fileData : `/api/files/${encodeURIComponent(fileData)}`;
				const defaultName = documentType === "winProbability" ? "win-probability-document" : "supporting-document";
				link.download = getFileNameFromDocument(fileData, defaultName);
				document.body.appendChild(link);
				link.click();
				document.body.removeChild(link);
				toast.success("Download started");
			}
		} catch (error) {
			console.error("Error downloading file:", error);
			toast.error("Failed to download file. Please try again.");
		}
	};

	if (isLoading) {
		return (
			<div className="flex items-center justify-center min-h-screen">
				<div className="text-muted-foreground">Loading opportunity details...</div>
			</div>
		);
	}

	if (!opportunity) {
		return (
			<div className="flex items-center justify-center min-h-screen">
				<div className="text-muted-foreground">Opportunity not found</div>
			</div>
		);
	}

	return (
		<div className="container mx-auto py-6 space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div className="flex items-center gap-4">
					<Button
						variant="ghost"
						size="sm"
						onClick={() => {
							if (controlPanel === "finance-project") {
								navigate("/finance-project/opportunities");
							} else {
								navigate("/projects/opportunities");
							}
						}}
					>
						<Icon icon="solar:arrow-left-bold-duotone" className="h-4 w-4 mr-2" />
						Back to Opportunities
					</Button>
					<div>
						<h1 className="text-2xl font-bold">{opportunity.name || "Opportunity Details"}</h1>
						<p className="text-sm text-muted-foreground">{opportunity.id}</p>
					</div>
				</div>
			</div>

			{/* Tabs */}
			<Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
				<TabsList className="grid w-full max-w-md grid-cols-3">
					<TabsTrigger value="view">View</TabsTrigger>
					<TabsTrigger value="update">Update</TabsTrigger>
					<TabsTrigger value="discussion">Discussion</TabsTrigger>
				</TabsList>

				{/* View Tab */}
				<TabsContent value="view" className="mt-6">
					<Card>
						<CardHeader>
							<CardTitle>Opportunity Information</CardTitle>
							<CardDescription>View all details of this opportunity</CardDescription>
						</CardHeader>
						<CardContent>
							<ScrollArea className="h-[calc(100vh-300px)]">
								<div className="grid gap-6 py-4">
									{/* Identification */}
									<div className="space-y-4">
										<h3 className="text-lg font-medium">Identification</h3>
										<div className="grid grid-cols-3 gap-4">
											<div>
												<Label className="text-sm font-medium">Database ID</Label>
												<p className="text-sm text-muted-foreground">{opportunity.dbId || "-"}</p>
											</div>
											<div>
												<Label className="text-sm font-medium">Opportunity ID</Label>
												<p className="text-sm text-muted-foreground">{opportunity.id || "-"}</p>
											</div>
											<div>
												<Label className="text-sm font-medium">Year</Label>
												<p className="text-sm text-muted-foreground">{opportunity.year || "-"}</p>
											</div>
										</div>
									</div>

									{/* Basic Information */}
									<div className="space-y-4">
										<h3 className="text-lg font-medium">Basic Information</h3>
										<div className="grid grid-cols-3 gap-4">
											<div>
												<Label className="text-sm font-medium">Name</Label>
												<p className="text-sm text-muted-foreground font-medium">{opportunity.name || "-"}</p>
											</div>
											<div>
												<Label className="text-sm font-medium">Department</Label>
												<p className="text-sm text-muted-foreground">{opportunity.department || "-"}</p>
											</div>
											<div>
												<Label className="text-sm font-medium">Country</Label>
												<p className="text-sm text-muted-foreground">
													<CountryDisplay value={opportunity.country} />
												</p>
											</div>
											<div>
												<Label className="text-sm font-medium">Legal Entity</Label>
												<p className="text-sm text-muted-foreground">{opportunity.legalEntity || "-"}</p>
											</div>
											<div>
												<Label className="text-sm font-medium">Client</Label>
												<p className="text-sm text-muted-foreground">{opportunity.client || "-"}</p>
											</div>
											<div>
												<Label className="text-sm font-medium">Contact</Label>
												<p className="text-sm text-muted-foreground">{opportunity.contact || "-"}</p>
											</div>
										</div>
									</div>

									{/* Project Details */}
									<div className="space-y-4">
										<h3 className="text-lg font-medium">Project Details</h3>
										<div>
											<Label className="text-sm font-medium">Description</Label>
											<p className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap">
												{opportunity.description || "-"}
											</p>
										</div>
										<div className="grid grid-cols-3 gap-4">
											<div>
												<Label className="text-sm font-medium">Feedback Deadline</Label>
												<p className="text-sm text-muted-foreground">
													{opportunity.feedbackDeadline
														? new Date(opportunity.feedbackDeadline).toLocaleDateString()
														: "-"}
												</p>
											</div>
											<div>
												<Label className="text-sm font-medium">Operation Date</Label>
												<p className="text-sm text-muted-foreground">
													{opportunity.operationDate ? new Date(opportunity.operationDate).toLocaleDateString() : "-"}
												</p>
											</div>
											<div>
												<Label className="text-sm font-medium">Expected Close Date</Label>
												<p className="text-sm text-muted-foreground">
													{opportunity.expectedCloseDate
														? new Date(opportunity.expectedCloseDate).toLocaleDateString()
														: "-"}
												</p>
											</div>
										</div>
									</div>

									{/* Financial Information */}
									<div className="space-y-4">
										<h3 className="text-lg font-medium">Financial Information</h3>
										<div className="grid grid-cols-3 gap-4">
											<div>
												<Label className="text-sm font-medium">Value</Label>
												<p className="text-sm text-muted-foreground font-medium">
													{formatCurrency(opportunity.value || 0)}
												</p>
											</div>
											<div>
												<Label className="text-sm font-medium">Bid Currency</Label>
												<p className="text-sm text-muted-foreground">{opportunity.bidCurrency || "-"}</p>
											</div>
											<div>
												<Label className="text-sm font-medium">Fund Agency</Label>
												<p className="text-sm text-muted-foreground">{opportunity.fundAgency || "-"}</p>
											</div>
											<div>
												<Label className="text-sm font-medium">Win Probability</Label>
												<div className="flex items-center gap-2 mt-1">
													<div className="flex-1 bg-secondary rounded-full h-2">
														<div
															className="bg-primary h-2 rounded-full transition-all"
															style={{ width: `${opportunity.winProbability || 0}%` }}
														/>
													</div>
													<span className="text-sm text-muted-foreground min-w-[3rem]">
														{opportunity.winProbability || 0}%
													</span>
												</div>
											</div>
										</div>
									</div>

									{/* Urgency & Decision */}
									<div className="space-y-4">
										<h3 className="text-lg font-medium">Urgency & Decision</h3>
										<div className="grid grid-cols-2 gap-4">
											<div>
												<Label className="text-sm font-medium">Urgency</Label>
												<div className="mt-1">
													<Badge variant={getUrgencyBadgeVariant(opportunity.urgency)}>
														{getUrgencyLabel(opportunity.urgency)}
													</Badge>
												</div>
											</div>
											<div>
												<Label className="text-sm font-medium">Decision</Label>
												<div className="mt-1">
													<Badge variant={getDecisionBadgeVariant(opportunity.decision)}>
														{getDecisionLabel(opportunity.decision)}
													</Badge>
												</div>
											</div>
										</div>
									</div>

									{/* Additional Information */}
									<div className="space-y-4">
										<h3 className="text-lg font-medium">Additional Information</h3>
										<div className="grid grid-cols-2 gap-4">
											<div>
												<Label className="text-sm font-medium">Assigned To</Label>
												{opportunity.assignedTo ? (
													<div className="flex flex-wrap gap-2 mt-1">
														{opportunity.assignedTo.split(",").map((email, idx) => (
															<Badge key={idx} variant="outline" className="text-xs">
																{email.trim()}
															</Badge>
														))}
													</div>
												) : (
													<p className="text-sm text-muted-foreground">-</p>
												)}
											</div>
											<div>
												<Label className="text-sm font-medium">Year</Label>
												<p className="text-sm text-muted-foreground">{opportunity.year || "-"}</p>
											</div>
										</div>
										<div>
											<Label className="text-sm font-medium">Comment</Label>
											<p className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap">
												{opportunity.comment || "-"}
											</p>
										</div>
									</div>

									{/* Documents */}
									{(opportunity.winProbabilityDocument || opportunity.supportingDocument) && (
										<div className="space-y-4">
											<h3 className="text-lg font-medium">Documents</h3>
											<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
												{opportunity.winProbabilityDocument && (
													<Card className="hover:shadow-md transition-shadow">
														<CardContent className="p-4">
															<div className="flex items-start gap-3">
																<div className="p-2 bg-primary/10 rounded-lg flex-shrink-0">
																	<Icon icon="solar:document-bold-duotone" className="h-6 w-6 text-primary" />
																</div>
																<div className="flex-1 min-w-0">
																	<Label className="text-sm font-semibold block mb-1">Win Probability Document</Label>
																	<p className="text-xs text-muted-foreground mb-2">
																		{getFileNameFromDocument(
																			opportunity.winProbabilityDocument,
																			"win-probability-document",
																		)}
																	</p>
																	<div className="flex gap-2">
																		<Button
																			variant="outline"
																			size="sm"
																			onClick={() =>
																				handleViewFile(opportunity.winProbabilityDocument!, "winProbability")
																			}
																			className="h-8 text-xs"
																		>
																			<Icon icon="solar:eye-bold-duotone" className="h-3.5 w-3.5 mr-1.5" />
																			View
																		</Button>
																		<Button
																			variant="outline"
																			size="sm"
																			onClick={() =>
																				handleDownloadFile(opportunity.winProbabilityDocument!, "winProbability")
																			}
																			className="h-8 text-xs"
																		>
																			<Icon icon="solar:download-bold-duotone" className="h-3.5 w-3.5 mr-1.5" />
																			Download
																		</Button>
																	</div>
																</div>
															</div>
														</CardContent>
													</Card>
												)}
												{opportunity.supportingDocument && (
													<Card className="hover:shadow-md transition-shadow">
														<CardContent className="p-4">
															<div className="flex items-start gap-3">
																<div className="p-2 bg-primary/10 rounded-lg flex-shrink-0">
																	<Icon icon="solar:document-bold-duotone" className="h-6 w-6 text-primary" />
																</div>
																<div className="flex-1 min-w-0">
																	<Label className="text-sm font-semibold block mb-1">Supporting Document</Label>
																	<p className="text-xs text-muted-foreground mb-2">
																		{getFileNameFromDocument(opportunity.supportingDocument, "supporting-document")}
																	</p>
																	<div className="flex gap-2">
																		<Button
																			variant="outline"
																			size="sm"
																			onClick={() => handleViewFile(opportunity.supportingDocument!, "supporting")}
																			className="h-8 text-xs"
																		>
																			<Icon icon="solar:eye-bold-duotone" className="h-3.5 w-3.5 mr-1.5" />
																			View
																		</Button>
																		<Button
																			variant="outline"
																			size="sm"
																			onClick={() => handleDownloadFile(opportunity.supportingDocument!, "supporting")}
																			className="h-8 text-xs"
																		>
																			<Icon icon="solar:download-bold-duotone" className="h-3.5 w-3.5 mr-1.5" />
																			Download
																		</Button>
																	</div>
																</div>
															</div>
														</CardContent>
													</Card>
												)}
											</div>
										</div>
									)}

									{/* System Information */}
									<div className="space-y-4">
										<h3 className="text-lg font-medium">System Information</h3>
										<div className="grid grid-cols-2 gap-4">
											<div>
												<Label className="text-sm font-medium">Created At</Label>
												<p className="text-sm text-muted-foreground">
													{opportunity.createdAt ? new Date(opportunity.createdAt).toLocaleString() : "-"}
												</p>
											</div>
											<div>
												<Label className="text-sm font-medium">Updated At</Label>
												<p className="text-sm text-muted-foreground">
													{opportunity.updatedAt ? new Date(opportunity.updatedAt).toLocaleString() : "-"}
												</p>
											</div>
										</div>
									</div>
								</div>
							</ScrollArea>
						</CardContent>
					</Card>
				</TabsContent>

				{/* Update Tab */}
				<TabsContent value="update" className="mt-6">
					<Card>
						<CardHeader>
							<CardTitle>Update Opportunity</CardTitle>
							<CardDescription>Modify the opportunity information</CardDescription>
						</CardHeader>
						<CardContent>
							<ScrollArea className="h-[calc(100vh-300px)]">
								<div className="grid gap-6 py-4">
									{/* Basic Information */}
									<div className="space-y-4">
										<h3 className="text-lg font-medium">Basic Information</h3>
										<div className="grid grid-cols-2 gap-4">
											<div className="space-y-2">
												<Label htmlFor="update-name">Name *</Label>
												<Input
													id="update-name"
													value={updateForm.name || ""}
													onChange={(e) => setUpdateForm({ ...updateForm, name: e.target.value })}
												/>
											</div>
											<div className="space-y-2">
												<Label htmlFor="update-department">Department *</Label>
												<Input
													id="update-department"
													value={updateForm.department || ""}
													onChange={(e) => setUpdateForm({ ...updateForm, department: e.target.value })}
												/>
											</div>
											<div className="space-y-2">
												<Label htmlFor="update-country">Country *</Label>
												<CountrySelect
													id="update-country"
													value={updateForm.country || ""}
													onValueChange={(country) => setUpdateForm({ ...updateForm, country })}
													placeholder="Select country"
												/>
											</div>
											<div className="space-y-2">
												<Label htmlFor="update-legal-entity">Legal Entity</Label>
												<Input
													id="update-legal-entity"
													value={updateForm.legalEntity || ""}
													onChange={(e) => setUpdateForm({ ...updateForm, legalEntity: e.target.value })}
												/>
											</div>
											<div className="space-y-2">
												<Label htmlFor="update-client">Client</Label>
												<Input
													id="update-client"
													value={updateForm.client || ""}
													onChange={(e) => setUpdateForm({ ...updateForm, client: e.target.value })}
												/>
											</div>
											<div className="space-y-2">
												<Label htmlFor="update-contact">Contact</Label>
												<Input
													id="update-contact"
													value={updateForm.contact || ""}
													onChange={(e) => setUpdateForm({ ...updateForm, contact: e.target.value })}
												/>
											</div>
										</div>
										<div className="space-y-2">
											<Label htmlFor="update-description">Description</Label>
											<Textarea
												id="update-description"
												value={updateForm.description || ""}
												onChange={(e) => setUpdateForm({ ...updateForm, description: e.target.value })}
												rows={4}
											/>
										</div>
									</div>

									{/* Dates */}
									<div className="space-y-4">
										<h3 className="text-lg font-medium">Dates</h3>
										<div className="grid grid-cols-3 gap-4">
											<div className="space-y-2">
												<Label htmlFor="update-feedback-deadline">Feedback Deadline</Label>
												<Input
													id="update-feedback-deadline"
													type="date"
													value={
														updateForm.feedbackDeadline
															? new Date(updateForm.feedbackDeadline).toISOString().split("T")[0]
															: ""
													}
													onChange={(e) =>
														setUpdateForm({ ...updateForm, feedbackDeadline: e.target.value || undefined })
													}
												/>
											</div>
											<div className="space-y-2">
												<Label htmlFor="update-operation-date">Operation Date</Label>
												<Input
													id="update-operation-date"
													type="date"
													value={
														updateForm.operationDate
															? new Date(updateForm.operationDate).toISOString().split("T")[0]
															: ""
													}
													onChange={(e) => setUpdateForm({ ...updateForm, operationDate: e.target.value || undefined })}
												/>
											</div>
											<div className="space-y-2">
												<Label htmlFor="update-expected-close-date">Expected Close Date</Label>
												<Input
													id="update-expected-close-date"
													type="date"
													value={
														updateForm.expectedCloseDate
															? new Date(updateForm.expectedCloseDate).toISOString().split("T")[0]
															: ""
													}
													onChange={(e) =>
														setUpdateForm({ ...updateForm, expectedCloseDate: e.target.value || undefined })
													}
												/>
											</div>
										</div>
									</div>

									{/* Financial Information */}
									<div className="space-y-4">
										<h3 className="text-lg font-medium">Financial Information</h3>
										<div className="grid grid-cols-3 gap-4">
											<div className="space-y-2">
												<Label htmlFor="update-value">Value</Label>
												<Input
													id="update-value"
													type="number"
													value={updateForm.value || 0}
													onChange={(e) => setUpdateForm({ ...updateForm, value: parseFloat(e.target.value) || 0 })}
												/>
											</div>
											<div className="space-y-2">
												<Label htmlFor="update-bid-currency">Bid Currency</Label>
												<Input
													id="update-bid-currency"
													value={updateForm.bidCurrency || ""}
													onChange={(e) => setUpdateForm({ ...updateForm, bidCurrency: e.target.value })}
												/>
											</div>
											<div className="space-y-2">
												<Label htmlFor="update-fund-agency">Fund Agency</Label>
												<Input
													id="update-fund-agency"
													value={updateForm.fundAgency || ""}
													onChange={(e) => setUpdateForm({ ...updateForm, fundAgency: e.target.value })}
												/>
											</div>
											<div className="space-y-2">
												<Label htmlFor="update-win-probability">Win Probability (%)</Label>
												<Input
													id="update-win-probability"
													type="number"
													min="0"
													max="100"
													value={updateForm.winProbability || 0}
													onChange={(e) =>
														setUpdateForm({ ...updateForm, winProbability: parseInt(e.target.value) || 0 })
													}
												/>
											</div>
										</div>
									</div>

									{/* Urgency & Decision */}
									<div className="space-y-4">
										<h3 className="text-lg font-medium">Urgency & Decision</h3>
										<div className="grid grid-cols-2 gap-4">
											<div className="space-y-2">
												<Label htmlFor="update-urgency">Urgency</Label>
												<Select
													value={updateForm.urgency || "not_urgent"}
													onValueChange={(value) => setUpdateForm({ ...updateForm, urgency: value })}
												>
													<SelectTrigger id="update-urgency">
														<SelectValue />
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
												<Label htmlFor="update-decision">Decision</Label>
												<Select
													value={updateForm.decision || "submitted"}
													onValueChange={(value) => setUpdateForm({ ...updateForm, decision: value })}
												>
													<SelectTrigger id="update-decision">
														<SelectValue />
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

									{/* Additional Information */}
									<div className="space-y-4">
										<h3 className="text-lg font-medium">Additional Information</h3>
										<div className="grid grid-cols-2 gap-4">
											<div className="space-y-2">
												<Label htmlFor="update-year">Year</Label>
												<Input
													id="update-year"
													value={updateForm.year || ""}
													onChange={(e) => setUpdateForm({ ...updateForm, year: e.target.value })}
												/>
											</div>
										</div>
										<div className="space-y-2">
											<Label htmlFor="update-assigned-to">Assigned To</Label>
											<div className="border rounded-md p-3 max-h-48 overflow-y-auto space-y-2">
												{isLoadingStaff ? (
													<p className="text-sm text-muted-foreground">Loading staff members...</p>
												) : staffMembers.length === 0 ? (
													<p className="text-sm text-muted-foreground">No staff members available</p>
												) : (
													staffMembers.map((staff) => {
														const isSelected = assignedToArray.includes(staff.email);
														const isCurrentUser = staff.email === currentUserEmail;
														return (
															<div
																key={staff.id}
																className={`flex items-center gap-3 p-2 rounded-md transition-colors ${
																	isSelected
																		? "bg-primary/10 border border-primary cursor-pointer"
																		: "hover:bg-muted border border-transparent cursor-pointer"
																}`}
																onClick={() => {
																	const currentAssigned = [...assignedToArray];
																	if (isSelected) {
																		const index = currentAssigned.indexOf(staff.email);
																		if (index > -1) {
																			currentAssigned.splice(index, 1);
																		}
																	} else {
																		currentAssigned.push(staff.email);
																	}
																	setAssignedToArray(currentAssigned);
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
											{assignedToArray.length > 0 && (
												<p className="text-xs text-muted-foreground mt-2">
													{assignedToArray.length} staff member{assignedToArray.length !== 1 ? "s" : ""} selected
												</p>
											)}
										</div>
										<div className="space-y-2">
											<Label htmlFor="update-comment">Comment</Label>
											<Textarea
												id="update-comment"
												value={updateForm.comment || ""}
												onChange={(e) => setUpdateForm({ ...updateForm, comment: e.target.value })}
												rows={3}
											/>
										</div>
									</div>

									{/* Action Buttons */}
									<div className="flex justify-end gap-2 pt-4 border-t">
										<Button
											variant="outline"
											onClick={() => {
												setUpdateForm(opportunity);
												setActiveTab("view");
												setSearchParams({ tab: "view" });
											}}
										>
											Cancel
										</Button>
										<Button onClick={handleUpdate} disabled={isUpdating}>
											{isUpdating ? "Updating..." : "Update Opportunity"}
										</Button>
									</div>
								</div>
							</ScrollArea>
						</CardContent>
					</Card>
				</TabsContent>

				{/* Discussion Tab */}
				<TabsContent value="discussion" className="mt-6">
					<Card>
						<CardHeader>
							<CardTitle>Discussion</CardTitle>
							<CardDescription>Team conversation and updates for this opportunity</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="flex flex-col items-center justify-center py-12 text-center">
								<div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
									<Icon icon="solar:chat-round-bold-duotone" className="h-8 w-8 text-primary" />
								</div>
								<p className="font-medium">Open team discussion</p>
								<p className="mt-1 max-w-md text-sm text-muted-foreground">
									Join the opportunity discussion to share updates, ask questions, and collaborate with your team.
								</p>
								<Button
									className="mt-6"
									onClick={() => navigate(`${getCollaborationPath(controlPanel, "discussion")}?opportunity=${id}`)}
								>
									<Icon icon="solar:chat-square-call-bold-duotone" className="mr-2 h-4 w-4" />
									Go to Discussion
								</Button>
							</div>
						</CardContent>
					</Card>
				</TabsContent>
			</Tabs>
		</div>
	);
}
