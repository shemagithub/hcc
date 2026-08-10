import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Input } from "@/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { Text } from "@/ui/typography";
import { toast } from "sonner";
import { CountryDisplay } from "@/components/country-select";
import { getUrgencyBadgeVariant, getUrgencyLabel } from "@/constants/opportunity-options";
import { useStaffInfo } from "@/store/staffStore";
import { getEOIGoDecisionLabel } from "@/constants/eoi-options";
import { getProposalManagePath } from "@/utils/opportunity-routes";
import opportunityProposalService, {
	type OpportunityProposalListItem,
	type ProposalDecision,
	type ProposalStatus,
	type UpsertOpportunityProposalRequest,
} from "@/api/services/opportunityProposalService";
import { buildDocumentViewerUrl } from "@/utils/document-utils";
import { canSelectProposalWon } from "@/utils/opportunity-proposal";

function formatCurrency(amount: number, currency = "USD") {
	return new Intl.NumberFormat("en-US", {
		style: "currency",
		currency,
		minimumFractionDigits: 0,
	}).format(amount);
}

function formatLabel(value: string) {
	return value
		.split("_")
		.map((word) => word.charAt(0).toUpperCase() + word.slice(1))
		.join(" ");
}

const proposalStatusOptions: ProposalStatus[] = ["draft", "submitted", "approved"];
const proposalDecisionOptions: ProposalDecision[] = ["pending", "under_review", "won", "rejected", "cancelled"];

export default function ProposalsPage() {
	const navigate = useNavigate();
	const staffInfo = useStaffInfo();
	const [searchTerm, setSearchTerm] = useState("");
	const [proposals, setProposals] = useState<OpportunityProposalListItem[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [fieldLoadingId, setFieldLoadingId] = useState<string | null>(null);
	const [stats, setStats] = useState({
		total: 0,
		proposal: 0,
		totalValue: 0,
		weightedValue: 0,
	});

	const userRole = (staffInfo?.role || "").toLowerCase();
	const shouldIncludeAll = userRole === "superadmin" || userRole === "finance";

	const loadProposals = useCallback(async () => {
		try {
			setIsLoading(true);
			const params: Record<string, string | number | boolean> = {
				page: 1,
				limit: 100,
			};

			if (searchTerm) {
				params.search = searchTerm;
			}

			if (shouldIncludeAll) {
				params.includeAll = true;
			}

			const response = await opportunityProposalService.listOpportunityProposals(params);
			const data = Array.isArray(response?.data) ? response.data : [];
			setProposals(data);

			if (response?.stats) {
				setStats({
					total: response.stats.total || 0,
					proposal: response.stats.proposal || 0,
					totalValue: response.stats.totalValue || 0,
					weightedValue: response.stats.weightedValue || 0,
				});
			}
		} catch (error: any) {
			console.error("Error loading proposals:", error);
			toast.error(error.message || "Failed to load proposals");
			setProposals([]);
		} finally {
			setIsLoading(false);
		}
	}, [searchTerm, shouldIncludeAll]);

	useEffect(() => {
		void loadProposals();
	}, [loadProposals]);

	const handleProposalFieldChange = async (
		item: OpportunityProposalListItem,
		field: "technicalStatus" | "financialStatus" | "decision",
		value: ProposalStatus | ProposalDecision,
	) => {
		const opportunity = item.opportunity;
		const idToUse = opportunity.dbId || opportunity.id;
		if (!idToUse) return;

		const rowKey = String(idToUse);
		const loadingKey = `${rowKey}-${field}`;

		if (
			field === "decision" &&
			value === "won" &&
			!canSelectProposalWon(item.proposal.technicalStatus, item.proposal.financialStatus)
		) {
			toast.error("Technical and financial proposals must be approved before selecting Won");
			return;
		}

		let payload: UpsertOpportunityProposalRequest = { [field]: value };

		if (field === "decision" && value === "won") {
			if (!item.proposal.implementationStartDate || !item.proposal.implementationDueDate) {
				toast.error("Implementation start and due dates are required before marking the proposal as Won");
				return;
			}
			payload = {
				decision: "won",
				implementationStartDate: item.proposal.implementationStartDate,
				implementationDueDate: item.proposal.implementationDueDate,
			};
		}

		setFieldLoadingId(loadingKey);
		try {
			const response = await opportunityProposalService.upsertOpportunityProposal(idToUse, payload);
			const updated = response?.data;

			setProposals((prev) =>
				prev.map((row) => {
					if (String(row.opportunity.dbId || row.opportunity.id) !== rowKey) {
						return row;
					}

					return {
						...row,
						proposal: {
							...row.proposal,
							technicalStatus: updated?.technicalStatus ?? row.proposal.technicalStatus,
							financialStatus: updated?.financialStatus ?? row.proposal.financialStatus,
							decision: updated?.decision ?? row.proposal.decision,
							implementationStartDate: updated?.implementationStartDate ?? row.proposal.implementationStartDate,
							implementationDueDate: updated?.implementationDueDate ?? row.proposal.implementationDueDate,
						},
					};
				}),
			);

			if (field === "decision" && value === "won" && updated?.contract?.id) {
				toast.success("Proposal won. Contract saved to Contract Management.");
			} else {
				toast.success("Proposal updated");
			}
		} catch (error: any) {
			console.error("Error updating proposal:", error);
			toast.error(error.message || "Failed to update proposal");
		} finally {
			setFieldLoadingId(null);
		}
	};

	const handleManageProposal = (item: OpportunityProposalListItem) => {
		const opportunity = item.opportunity;
		const idToUse = opportunity.dbId || opportunity.id;
		if (!idToUse) {
			toast.error("Cannot open proposal: opportunity ID not found");
			return;
		}
		navigate(getProposalManagePath(idToUse));
	};

	const handleViewProposalAttachment = async (item: OpportunityProposalListItem, type: "technical" | "financial") => {
		const opportunity = item.opportunity;
		const idToUse = opportunity.dbId || opportunity.id;
		if (!idToUse) return;

		const hasAttachment =
			type === "technical" ? item.proposal.hasTechnicalAttachment : item.proposal.hasFinancialAttachment;

		if (!hasAttachment) {
			toast.error(`No ${type} attachment found`);
			return;
		}

		try {
			const response = await opportunityProposalService.getOpportunityProposal(idToUse);
			const proposal = response?.data;
			const fileData = type === "technical" ? proposal?.technicalAttachment : proposal?.financialAttachment;
			const fileName = type === "technical" ? proposal?.technicalAttachmentName : proposal?.financialAttachmentName;

			if (!fileData) {
				toast.error(`No ${type} attachment found`);
				return;
			}

			navigate(buildDocumentViewerUrl(`${idToUse}-${type}`, fileData, `${type}-proposal`, fileName));
		} catch (error: any) {
			toast.error(error.message || "Failed to open attachment");
		}
	};

	const handleViewOpportunity = (item: OpportunityProposalListItem) => {
		const opportunity = item.opportunity;
		const idToUse = opportunity.dbId || opportunity.id;
		if (!idToUse) return;
		navigate(`/projects/opportunities/${idToUse}?tab=view`);
	};

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold tracking-tight">Proposals</h1>
					<p className="text-muted-foreground">
						Manage technical and financial proposals for opportunities in the pipeline
					</p>
				</div>
			</div>

			<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Active Proposals</CardTitle>
						<Icon icon="solar:document-add-bold-duotone" className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{proposals.length}</div>
						<p className="text-xs text-muted-foreground">{stats.proposal} in proposal stage overall</p>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Pipeline Value</CardTitle>
						<Icon icon="solar:dollar-bold-duotone" className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">
							{formatCurrency(proposals.reduce((sum, item) => sum + (item.opportunity.value || 0), 0))}
						</div>
						<p className="text-xs text-muted-foreground">Combined proposal value</p>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Weighted Value</CardTitle>
						<Icon icon="solar:chart-2-bold-duotone" className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{formatCurrency(stats.weightedValue)}</div>
						<p className="text-xs text-muted-foreground">Across all opportunities</p>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Opportunities</CardTitle>
						<Icon icon="solar:target-bold-duotone" className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{stats.total}</div>
						<p className="text-xs text-muted-foreground">In your pipeline scope</p>
					</CardContent>
				</Card>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>Proposal Submissions</CardTitle>
					<CardDescription>
						Opportunities copied to the proposal stage. SuperAdmin sees all; other users see assigned opportunities
						only.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<div className="flex items-center space-x-2 mb-4">
						<Input
							placeholder="Search proposals..."
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
							className="max-w-sm"
						/>
					</div>

					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Opportunity</TableHead>
								<TableHead>Department</TableHead>
								<TableHead>Country</TableHead>
								<TableHead>Client</TableHead>
								<TableHead>Value</TableHead>
								<TableHead>Urgency</TableHead>
								<TableHead>Technical</TableHead>
								<TableHead>Financial</TableHead>
								<TableHead>Proposal Decision</TableHead>
								<TableHead>Assigned To</TableHead>
								<TableHead>Actions</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{isLoading ? (
								<TableRow>
									<TableCell colSpan={11} className="text-center py-8">
										<Text>Loading proposals...</Text>
									</TableCell>
								</TableRow>
							) : proposals.length === 0 ? (
								<TableRow>
									<TableCell colSpan={11} className="text-center py-8 text-muted-foreground">
										No proposals found. Copy an opportunity to Proposal from the Opportunities page.
									</TableCell>
								</TableRow>
							) : (
								proposals.map((item) => {
									const opportunity = item.opportunity;
									const proposal = item.proposal;
									const rowKey = String(opportunity.dbId || opportunity.id);
									const technicalLoading = fieldLoadingId === `${rowKey}-technicalStatus`;
									const financialLoading = fieldLoadingId === `${rowKey}-financialStatus`;
									const decisionLoading = fieldLoadingId === `${rowKey}-decision`;
									const canSelectWon = canSelectProposalWon(proposal.technicalStatus, proposal.financialStatus);
									return (
										<TableRow key={rowKey}>
											<TableCell>
												<div>
													<div className="font-medium">{opportunity.name}</div>
													<div className="text-sm text-muted-foreground">{opportunity.id}</div>
													{opportunity.linkedEoiGoDecision === "go" ? (
														<Badge variant="outline" className="mt-1 text-xs">
															From EOI · {getEOIGoDecisionLabel("go")}
														</Badge>
													) : null}
												</div>
											</TableCell>
											<TableCell>
												<Badge variant="outline">{opportunity.department}</Badge>
											</TableCell>
											<TableCell>
												<CountryDisplay value={opportunity.country} />
											</TableCell>
											<TableCell>{opportunity.client}</TableCell>
											<TableCell className="font-medium">
												{formatCurrency(opportunity.value || 0, opportunity.bidCurrency || "USD")}
											</TableCell>
											<TableCell>
												<Badge variant={getUrgencyBadgeVariant(opportunity.urgency)}>
													{getUrgencyLabel(opportunity.urgency)}
												</Badge>
											</TableCell>
											<TableCell>
												<Select
													value={proposal.technicalStatus}
													onValueChange={(value: ProposalStatus) =>
														handleProposalFieldChange(item, "technicalStatus", value)
													}
													disabled={technicalLoading}
												>
													<SelectTrigger className="h-8 w-[130px]">
														<SelectValue placeholder="Status" />
													</SelectTrigger>
													<SelectContent>
														{proposalStatusOptions.map((status) => (
															<SelectItem key={status} value={status}>
																{formatLabel(status)}
															</SelectItem>
														))}
													</SelectContent>
												</Select>
											</TableCell>
											<TableCell>
												<Select
													value={proposal.financialStatus}
													onValueChange={(value: ProposalStatus) =>
														handleProposalFieldChange(item, "financialStatus", value)
													}
													disabled={financialLoading}
												>
													<SelectTrigger className="h-8 w-[130px]">
														<SelectValue placeholder="Status" />
													</SelectTrigger>
													<SelectContent>
														{proposalStatusOptions.map((status) => (
															<SelectItem key={status} value={status}>
																{formatLabel(status)}
															</SelectItem>
														))}
													</SelectContent>
												</Select>
											</TableCell>
											<TableCell>
												<Select
													value={proposal.decision}
													onValueChange={(value: ProposalDecision) =>
														handleProposalFieldChange(item, "decision", value)
													}
													disabled={decisionLoading}
												>
													<SelectTrigger className="h-8 w-[140px]">
														<SelectValue placeholder="Decision" />
													</SelectTrigger>
													<SelectContent>
														{proposalDecisionOptions.map((decision) => (
															<SelectItem
																key={decision}
																value={decision}
																disabled={decision === "won" && !canSelectWon}
															>
																{formatLabel(decision)}
															</SelectItem>
														))}
													</SelectContent>
												</Select>
											</TableCell>
											<TableCell>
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
											<TableCell>
												<div className="flex items-center space-x-2">
													<Button
														variant="ghost"
														size="sm"
														onClick={() => handleManageProposal(item)}
														title="Manage Proposal"
													>
														<Icon icon="solar:document-add-bold-duotone" className="h-4 w-4" />
													</Button>
													<Button
														variant="ghost"
														size="sm"
														onClick={() => handleViewProposalAttachment(item, "technical")}
														title="View Technical Attachment"
														disabled={!proposal.hasTechnicalAttachment}
													>
														<Icon icon="solar:paperclip-bold-duotone" className="h-4 w-4" />
													</Button>
													<Button
														variant="ghost"
														size="sm"
														onClick={() => handleViewProposalAttachment(item, "financial")}
														title="View Financial Attachment"
														disabled={!proposal.hasFinancialAttachment}
													>
														<Icon icon="solar:wallet-money-bold-duotone" className="h-4 w-4" />
													</Button>
													<Button
														variant="ghost"
														size="sm"
														onClick={() => handleViewOpportunity(item)}
														title="View Opportunity"
													>
														<Icon icon="solar:eye-bold-duotone" className="h-4 w-4" />
													</Button>
												</div>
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
