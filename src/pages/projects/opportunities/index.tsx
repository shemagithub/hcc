import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router";
import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/ui/dropdown-menu";
import { Input } from "@/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { toast } from "sonner";
import opportunityService, { type Opportunity as OpportunityType } from "@/api/services/opportunityService";
import { useStaffInfo } from "@/store/staffStore";
import { useControlPanelContext } from "@/hooks/use-control-panel-context";
import { CountryDisplay } from "@/components/country-select";
import {
	OPPORTUNITY_DECISIONS,
	OPPORTUNITY_URGENCY_LEVELS,
	getDecisionBadgeVariant,
	getDecisionLabel,
	getUrgencyBadgeVariant,
	getUrgencyLabel,
} from "@/constants/opportunity-options";
import { useConfirm } from "@/components/confirm-dialog";
import { PIPELINE_STAGE_LABELS } from "@/constants/opportunity-pipeline";
import { useOpportunityPipelineActions } from "@/hooks/use-opportunity-pipeline-actions";
import {
	getActivePipelineStage,
	getOpportunityRowHoverCellClass,
	getOpportunityRowKey,
	isInEOIStage,
	isInProposalStage,
	opportunityActionCellClass,
	opportunityPipelineBadgeClass,
} from "@/utils/opportunity-pipeline";
import { cn } from "@/utils";

// Use the Opportunity type from the service
type Opportunity = OpportunityType;

export default function OpportunitiesPage() {
	const navigate = useNavigate();
	const { confirm } = useConfirm();
	const staffInfo = useStaffInfo();
	const controlPanel = useControlPanelContext();
	const [searchTerm, setSearchTerm] = useState("");
	const [urgencyFilter, setUrgencyFilter] = useState<string>("all");
	const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [isDeleting, setIsDeleting] = useState(false);
	const [hoveredRowId, setHoveredRowId] = useState<string | null>(null);
	const [stats, setStats] = useState({
		total: 0,
		totalValue: 0,
		weightedValue: 0,
		open: 0,
		qualified: 0,
		proposal: 0,
		won: 0,
		lost: 0,
	});

	// Check if user has SuperAdmin or Finance role
	const userRole = (staffInfo?.role || "").toLowerCase();
	const isSuperAdmin = userRole === "superadmin" || userRole === "finance";

	// For project-manager control panel, always filter by assigned user (unless SuperAdmin/Finance)
	// The backend will automatically filter by the logged-in user's email if includeAll is not set
	const shouldIncludeAll = isSuperAdmin && controlPanel !== "project-manager";

	const loadOpportunities = useCallback(async () => {
		try {
			setIsLoading(true);
			const params: any = {
				page: 1,
				limit: 100,
			};

			if (urgencyFilter !== "all") {
				params.urgency = urgencyFilter;
			}

			if (searchTerm) {
				params.search = searchTerm;
			}

			if (shouldIncludeAll) {
				params.includeAll = true;
			}

			const response = await opportunityService.getOpportunities(params);
			let opportunitiesData: Opportunity[] = [];

			if (response?.data && Array.isArray(response.data)) {
				opportunitiesData = response.data;
			} else if (Array.isArray(response)) {
				opportunitiesData = response;
			}
			setOpportunities(opportunitiesData);

			if (response?.stats) {
				setStats(response.stats);
			}
		} catch (error: any) {
			console.error("Error loading opportunities:", error);
			if (error.response?.status === 401 || error.message?.includes("Authentication")) {
				toast.error("Please sign in to view opportunities");
			} else {
				toast.error(error.message || "Failed to load opportunities");
			}
			setOpportunities([]);
		} finally {
			setIsLoading(false);
		}
	}, [urgencyFilter, searchTerm, shouldIncludeAll]);

	const { pipelineLoadingId, handleEOIAction, handleProposalAction } = useOpportunityPipelineActions(loadOpportunities);

	useEffect(() => {
		loadOpportunities();
	}, [loadOpportunities, staffInfo, controlPanel]);

	const filteredOpportunities = Array.isArray(opportunities)
		? opportunities.filter((opp) => {
				if (!searchTerm) return true;
				const searchLower = searchTerm.toLowerCase();
				return (
					opp.name?.toLowerCase().includes(searchLower) ||
					opp.client?.toLowerCase().includes(searchLower) ||
					opp.department?.toLowerCase().includes(searchLower) ||
					opp.country?.toLowerCase().includes(searchLower)
				);
			})
		: [];

	const totalValue = stats.totalValue || 0;
	const weightedValue = stats.weightedValue || 0;

	const formatCurrency = (amount: number) => {
		return new Intl.NumberFormat("en-US", {
			style: "currency",
			currency: "USD",
			minimumFractionDigits: 0,
		}).format(amount);
	};

	const handleViewFile = (fileName: string, fileType?: string) => {
		// Check if the file is a URL or base64 data
		let fileUrl = fileName;
		let fileTypeToUse = fileType || "application/pdf";

		// MIME type mapping for common file extensions
		const getMimeTypeFromExtension = (filename: string): string => {
			const ext = filename.split(".").pop()?.toLowerCase();
			const mimeTypes: Record<string, string> = {
				pdf: "application/pdf",
				jpg: "image/jpeg",
				jpeg: "image/jpeg",
				png: "image/png",
				gif: "image/gif",
				webp: "image/webp",
				svg: "image/svg+xml",
				doc: "application/msword",
				docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
				xls: "application/vnd.ms-excel",
				xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
				txt: "text/plain",
				csv: "text/csv",
				html: "text/html",
				xml: "application/xml",
				json: "application/json",
			};
			return ext ? mimeTypes[ext] || "application/octet-stream" : "application/octet-stream";
		};

		// If it's a base64 data URL, use it directly
		if (fileName.startsWith("data:")) {
			fileUrl = fileName;
			fileTypeToUse = fileName.split(";")[0].split(":")[1];
		} else if (fileName.startsWith("http://") || fileName.startsWith("https://")) {
			// If it's a full URL, use it directly
			fileUrl = fileName;
			// Determine file type from URL extension if not provided
			if (!fileType) {
				fileTypeToUse = getMimeTypeFromExtension(fileName);
			}
		} else {
			// If it's just a filename, construct a URL (assuming files are stored in a public folder)
			// You may need to adjust this based on your file storage setup
			fileUrl = `/api/files/${encodeURIComponent(fileName)}`;
			// Determine file type from filename extension if not provided
			if (!fileType) {
				fileTypeToUse = getMimeTypeFromExtension(fileName);
			}
		}

		// Navigate to the document viewer page
		const fileNameForUrl = fileName.split("/").pop() || fileName;
		const params = new URLSearchParams({
			url: encodeURIComponent(fileUrl),
			name: encodeURIComponent(fileNameForUrl),
			type: encodeURIComponent(fileTypeToUse),
		});
		navigate(`/projects/opportunities/document-viewer/${encodeURIComponent(fileNameForUrl)}?${params.toString()}`);
	};

	const handleDownloadFile = async (fileName: string, fileUrl: string) => {
		try {
			// Create a temporary anchor element to trigger download
			const link = document.createElement("a");
			link.href = fileUrl;
			link.download = fileName;
			document.body.appendChild(link);
			link.click();
			document.body.removeChild(link);

			toast.success(`Downloading ${fileName}...`);
		} catch (error) {
			console.error("Error downloading file:", error);
			toast.error("Failed to download file");
		}
	};

	const handleViewOpportunity = (opportunity: Opportunity) => {
		// Use database ID if available, otherwise use opportunity_id
		// Backend can find by either ID
		const idToUse = opportunity.dbId || opportunity.id || String(opportunity.id);
		if (!idToUse) {
			toast.error("Cannot view opportunity: ID not found");
			return;
		}
		// Use control panel context to determine the correct path
		if (controlPanel === "finance-project") {
			navigate(`/finance-project/opportunities/${idToUse}?tab=view`);
		} else {
			navigate(`/projects/opportunities/${idToUse}?tab=view`);
		}
	};

	const handleDiscussionOpportunity = (opportunity: Opportunity) => {
		const idToUse = opportunity.dbId || opportunity.id;
		// Use control panel context to determine the correct path
		if (controlPanel === "finance-project") {
			navigate(`/finance-project/opportunities/${idToUse}?tab=discussion`);
		} else {
			navigate(`/projects/opportunities/${idToUse}?tab=discussion`);
		}
	};

	const handleUpdateOpportunity = (opportunity: Opportunity) => {
		const idToUse = opportunity.dbId || opportunity.id;
		// Use control panel context to determine the correct path
		if (controlPanel === "finance-project") {
			navigate(`/finance-project/opportunities/${idToUse}?tab=update`);
		} else {
			navigate(`/projects/opportunities/${idToUse}?tab=update`);
		}
	};

	const handleDeleteOpportunity = async (opportunity: Opportunity) => {
		if (!(await confirm(`Are you sure you want to delete "${opportunity.name}"?`))) {
			return;
		}
		try {
			setIsDeleting(true);
			// Use dbId if available, otherwise use id
			const idToUse = opportunity.dbId || opportunity.id;
			const response = await opportunityService.deleteOpportunity(idToUse);
			toast.success(response?.message || "Opportunity deleted successfully");
			await loadOpportunities();
		} catch (error: any) {
			console.error("Error deleting opportunity:", error);
			toast.error(error.message || "Failed to delete opportunity");
		} finally {
			setIsDeleting(false);
		}
	};

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold tracking-tight">Opportunities</h1>
					<p className="text-muted-foreground">Track and manage business opportunities and potential projects</p>
				</div>
				<Button onClick={() => navigate("/projects/opportunities/create")}>
					<Icon icon="solar:add-circle-bold-duotone" className="mr-2 h-4 w-4" />
					New Opportunity
				</Button>
			</div>

			{/* Stats Cards */}
			<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Opportunities</CardTitle>
						<Icon icon="solar:target-bold-duotone" className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{stats.total}</div>
						<p className="text-xs text-muted-foreground">{filteredOpportunities.length} filtered</p>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Value</CardTitle>
						<Icon icon="solar:dollar-bold-duotone" className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{formatCurrency(totalValue)}</div>
						<p className="text-xs text-muted-foreground">Total opportunity value</p>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Weighted Value</CardTitle>
						<Icon icon="solar:chart-bold-duotone" className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{formatCurrency(weightedValue)}</div>
						<p className="text-xs text-muted-foreground">Expected value</p>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Win Rate</CardTitle>
						<Icon icon="solar:trophy-bold-duotone" className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">
							{stats.total > 0 ? Math.round((stats.won / stats.total) * 100) : 0}%
						</div>
						<p className="text-xs text-muted-foreground">
							{stats.won} won / {stats.total} total
						</p>
					</CardContent>
				</Card>
			</div>

			{/* Filters and Search */}
			<Card>
				<CardHeader>
					<CardTitle>Opportunities</CardTitle>
					<CardDescription>Manage and track all business opportunities</CardDescription>
				</CardHeader>
				<CardContent>
					<div className="flex items-center space-x-2 mb-4">
						<Input
							placeholder="Search opportunities..."
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
							className="max-w-sm"
						/>
						<Select value={urgencyFilter} onValueChange={setUrgencyFilter}>
							<SelectTrigger className="w-[200px]">
								<SelectValue placeholder="Filter by urgency" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">All Urgency</SelectItem>
								{OPPORTUNITY_URGENCY_LEVELS.map((item) => (
									<SelectItem key={item.value} value={item.value}>
										{item.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>

					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Opportunity</TableHead>
								<TableHead>Department</TableHead>
								<TableHead>Country</TableHead>
								<TableHead>Client</TableHead>
								<TableHead>Contact</TableHead>
								<TableHead>Value</TableHead>
								<TableHead>Currency</TableHead>
								<TableHead>Urgency</TableHead>
								<TableHead>Decision</TableHead>
								<TableHead>Win Probability</TableHead>
								<TableHead>Expected Close</TableHead>
								<TableHead>Assigned To</TableHead>
								<TableHead>Actions</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{isLoading ? (
								<TableRow>
									<TableCell colSpan={13} className="text-center py-8">
										Loading opportunities...
									</TableCell>
								</TableRow>
							) : filteredOpportunities.length === 0 ? (
								<TableRow>
									<TableCell colSpan={14} className="text-center py-8 text-muted-foreground">
										No opportunities found
									</TableCell>
								</TableRow>
							) : (
								filteredOpportunities.map((opportunity) => {
									const rowKey = getOpportunityRowKey(opportunity);
									const pipelineStage = getActivePipelineStage(opportunity);
									const showEoiAction = !isInEOIStage(opportunity);
									const showProposalAction = !isInProposalStage(opportunity);
									const isHovered = hoveredRowId === rowKey;
									const isPipelineLoading = pipelineLoadingId === rowKey;
									const hoverCellClass = getOpportunityRowHoverCellClass(pipelineStage);

									return (
										<TableRow
											key={rowKey}
											className={cn(
												"group hover:bg-transparent relative",
												pipelineStage && isHovered && "shadow-[inset_4px_0_0_0_rgb(34,197,94)]",
											)}
											onMouseEnter={() => setHoveredRowId(rowKey)}
											onMouseLeave={() => setHoveredRowId(null)}
										>
											<TableCell className={hoverCellClass}>
												<div className="flex items-start gap-3">
													{pipelineStage && isHovered ? (
														<Badge className={cn("shrink-0", opportunityPipelineBadgeClass)}>
															{PIPELINE_STAGE_LABELS[pipelineStage]}
														</Badge>
													) : null}
													<div>
														<div className="font-medium">{opportunity.name}</div>
														<div className="text-sm text-muted-foreground">{opportunity.id}</div>
														<div className="text-xs text-muted-foreground">{opportunity.legalEntity}</div>
													</div>
												</div>
											</TableCell>
											<TableCell className={hoverCellClass}>
												<Badge variant="outline">{opportunity.department}</Badge>
											</TableCell>
											<TableCell className={hoverCellClass}>
												<CountryDisplay value={opportunity.country} />
											</TableCell>
											<TableCell className={hoverCellClass}>{opportunity.client}</TableCell>
											<TableCell className={hoverCellClass}>{opportunity.contact}</TableCell>
											<TableCell className={cn("font-medium", hoverCellClass)}>
												{formatCurrency(opportunity.value || 0)}
											</TableCell>
											<TableCell className={hoverCellClass}>{opportunity.bidCurrency}</TableCell>
											<TableCell className={hoverCellClass}>
												<Badge variant={getUrgencyBadgeVariant(opportunity.urgency)}>
													{getUrgencyLabel(opportunity.urgency)}
												</Badge>
											</TableCell>
											<TableCell className={hoverCellClass}>
												<Badge variant={getDecisionBadgeVariant(opportunity.decision)}>
													{getDecisionLabel(opportunity.decision)}
												</Badge>
											</TableCell>
											<TableCell className={hoverCellClass}>
												<div className="flex items-center space-x-2">
													<div className="w-16 bg-secondary rounded-full h-2">
														<div
															className="bg-primary h-2 rounded-full"
															style={{ width: `${opportunity.winProbability}%` }}
														/>
													</div>
													<span className="text-sm">{opportunity.winProbability}%</span>
												</div>
											</TableCell>
											<TableCell className={hoverCellClass}>{opportunity.expectedCloseDate || "-"}</TableCell>
											<TableCell className={hoverCellClass}>
												{opportunity.assignedTo ? (
													<div className="flex flex-wrap gap-1">
														{opportunity.assignedTo.split(",").map((email, idx) => (
															<Badge key={idx} variant="secondary" className="text-xs">
																{email.trim()}
															</Badge>
														))}
													</div>
												) : (
													"-"
												)}
											</TableCell>
											<TableCell className={opportunityActionCellClass}>
												<DropdownMenu>
													<DropdownMenuTrigger asChild>
														<Button variant="ghost" size="sm" className="h-8 w-8 p-0">
															<Icon icon="solar:menu-dots-bold-duotone" className="h-4 w-4" />
														</Button>
													</DropdownMenuTrigger>
													<DropdownMenuContent align="end" className="w-56">
														<DropdownMenuItem onClick={() => handleViewOpportunity(opportunity)}>
															<Icon icon="solar:eye-bold-duotone" className="mr-2 h-4 w-4" />
															View Details
														</DropdownMenuItem>
														<DropdownMenuItem onClick={() => handleDiscussionOpportunity(opportunity)}>
															<Icon icon="solar:chat-round-bold-duotone" className="mr-2 h-4 w-4" />
															Discussion
														</DropdownMenuItem>
														<DropdownMenuItem onClick={() => handleUpdateOpportunity(opportunity)}>
															<Icon icon="solar:edit-bold-duotone" className="mr-2 h-4 w-4" />
															Update
														</DropdownMenuItem>
														{(showEoiAction || showProposalAction) && (
															<>
																<DropdownMenuSeparator />
																{showEoiAction ? (
																	<DropdownMenuItem
																		onClick={() => handleEOIAction(opportunity)}
																		disabled={isPipelineLoading}
																	>
																		<Icon icon="solar:document-text-bold-duotone" className="mr-2 h-4 w-4" />
																		{isPipelineLoading
																			? "Creating Expression of Interest..."
																			: "Expression of Interest"}
																	</DropdownMenuItem>
																) : null}
																{showProposalAction ? (
																	<DropdownMenuItem
																		onClick={() => handleProposalAction(opportunity)}
																		disabled={isPipelineLoading}
																	>
																		<Icon icon="solar:document-add-bold-duotone" className="mr-2 h-4 w-4" />
																		{isPipelineLoading ? "Creating Proposal..." : "Proposal"}
																	</DropdownMenuItem>
																) : null}
															</>
														)}
														<DropdownMenuSeparator />
														<DropdownMenuItem
															onClick={() => handleDeleteOpportunity(opportunity)}
															className="text-destructive focus:text-destructive"
															disabled={isDeleting}
														>
															<Icon icon="solar:trash-bin-trash-bold-duotone" className="mr-2 h-4 w-4" />
															{isDeleting ? "Deleting..." : "Delete"}
														</DropdownMenuItem>
													</DropdownMenuContent>
												</DropdownMenu>
											</TableCell>
										</TableRow>
									);
								})
							)}
						</TableBody>
					</Table>
				</CardContent>
			</Card>
		</div>
	);
}
