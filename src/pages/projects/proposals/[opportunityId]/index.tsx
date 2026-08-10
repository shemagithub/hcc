import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { Icon } from "@/components/icon";
import { CountryDisplay } from "@/components/country-select";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Textarea } from "@/ui/textarea";
import { Text, Title } from "@/ui/typography";
import { toast } from "sonner";
import type { Opportunity } from "@/api/services/opportunityService";
import opportunityProposalService, {
	type ProposalDecision,
	type ProposalStatus,
	type UpsertOpportunityProposalRequest,
} from "@/api/services/opportunityProposalService";
import { DocumentAttachmentField } from "@/components/document-attachment/attachment-field";
import {
	getDecisionBadgeVariant,
	getDecisionLabel,
	getUrgencyBadgeVariant,
	getUrgencyLabel,
} from "@/constants/opportunity-options";
import { canSelectProposalWon, normalizeProposalDecision } from "@/utils/opportunity-proposal";

const proposalStatusOptions: ProposalStatus[] = ["draft", "submitted", "approved"];
const proposalDecisionOptions: ProposalDecision[] = ["pending", "under_review", "won", "rejected", "cancelled"];

function formatLabel(value: string) {
	return value
		.split("_")
		.map((word) => word.charAt(0).toUpperCase() + word.slice(1))
		.join(" ");
}

function formatCurrency(amount: number, currency = "USD") {
	return new Intl.NumberFormat("en-US", {
		style: "currency",
		currency,
		minimumFractionDigits: 0,
	}).format(amount);
}

export default function OpportunityProposalPage() {
	const { opportunityId } = useParams<{ opportunityId: string }>();
	const navigate = useNavigate();
	const [opportunity, setOpportunity] = useState<Opportunity | null>(null);
	const [form, setForm] = useState<UpsertOpportunityProposalRequest>({
		technicalProposal: "",
		financialProposal: "",
		technicalStatus: "draft",
		financialStatus: "draft",
		decision: "pending",
		implementationStartDate: "",
		implementationDueDate: "",
		technicalAttachment: null,
		technicalAttachmentName: null,
		financialAttachment: null,
		financialAttachmentName: null,
	});
	const [isLoading, setIsLoading] = useState(true);
	const [isSaving, setIsSaving] = useState(false);
	const [linkedContractId, setLinkedContractId] = useState<number | null>(null);

	useEffect(() => {
		if (opportunityId) {
			void loadProposal();
		}
	}, [opportunityId]);

	const loadProposal = async () => {
		if (!opportunityId) return;

		setIsLoading(true);
		try {
			const response = await opportunityProposalService.getOpportunityProposal(opportunityId);
			const data = response.data;
			if (!data?.opportunity) {
				toast.error("Opportunity not found");
				navigate("/projects/proposals");
				return;
			}

			setOpportunity(data.opportunity);
			setLinkedContractId(data.contract?.id ?? null);
			setForm({
				technicalProposal: data.technicalProposal || "",
				financialProposal: data.financialProposal || "",
				technicalStatus: data.technicalStatus || "draft",
				financialStatus: data.financialStatus || "draft",
				decision: normalizeProposalDecision(data.decision),
				implementationStartDate: data.implementationStartDate || "",
				implementationDueDate: data.implementationDueDate || "",
				technicalAttachment: data.technicalAttachment || null,
				technicalAttachmentName: data.technicalAttachmentName || null,
				financialAttachment: data.financialAttachment || null,
				financialAttachmentName: data.financialAttachmentName || null,
			});
		} catch (error: any) {
			console.error("Error loading proposal:", error);
			toast.error(error.message || "Failed to load proposal");
			navigate("/projects/proposals");
		} finally {
			setIsLoading(false);
		}
	};

	const handleSave = async () => {
		if (!opportunityId) return;

		if (
			form.decision === "won" &&
			!canSelectProposalWon(form.technicalStatus || "draft", form.financialStatus || "draft")
		) {
			toast.error("Technical and financial proposals must be approved before decision can be Won");
			return;
		}

		if (form.decision === "won" && (!form.implementationStartDate || !form.implementationDueDate)) {
			toast.error("Implementation start and due dates are required when decision is Won");
			return;
		}

		setIsSaving(true);
		try {
			const response = await opportunityProposalService.upsertOpportunityProposal(opportunityId, {
				...form,
				implementationStartDate: form.implementationStartDate || null,
				implementationDueDate: form.implementationDueDate || null,
			});

			if (form.decision === "won" && response.data?.contract?.id) {
				setLinkedContractId(response.data.contract.id);
				toast.success("Proposal won. Contract saved to Contract Management.");
			} else {
				toast.success(response.message || "Proposal saved successfully");
			}
			await loadProposal();
		} catch (error: any) {
			console.error("Error saving proposal:", error);
			toast.error(error.message || "Failed to save proposal");
		} finally {
			setIsSaving(false);
		}
	};

	if (isLoading) {
		return (
			<div className="flex min-h-[320px] items-center justify-center text-muted-foreground">Loading proposal...</div>
		);
	}

	if (!opportunity) {
		return null;
	}

	const canSelectWon = canSelectProposalWon(form.technicalStatus || "draft", form.financialStatus || "draft");

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between gap-4">
				<div>
					<Title as="h1" className="text-3xl font-bold">
						Proposal
					</Title>
					<Text className="text-muted-foreground">Manage technical and financial proposals for this opportunity</Text>
				</div>
				<Button variant="outline" onClick={() => navigate("/projects/proposals")}>
					<Icon icon="solar:arrow-left-bold-duotone" className="mr-2 h-4 w-4" />
					Back to Proposals
				</Button>
			</div>

			{linkedContractId && (
				<Card className="border-green-200 bg-green-50/40">
					<CardContent className="flex items-center justify-between gap-4 py-4">
						<div>
							<Text className="font-medium">Contract created</Text>
							<Text variant="body2" className="text-muted-foreground">
								This won proposal has a linked contract in Contract Management.
							</Text>
						</div>
						<Button variant="outline" onClick={() => navigate(`/finance/contracts/${linkedContractId}`)}>
							Open Contract
						</Button>
					</CardContent>
				</Card>
			)}

			<Card>
				<CardHeader>
					<CardTitle>{opportunity.name}</CardTitle>
					<CardDescription>
						{opportunity.id} · {opportunity.client}
					</CardDescription>
				</CardHeader>
				<CardContent>
					<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
						<div>
							<Label className="text-xs text-muted-foreground">Department</Label>
							<p className="text-sm font-medium">{opportunity.department}</p>
						</div>
						<div>
							<Label className="text-xs text-muted-foreground">Country</Label>
							<div className="mt-1">
								<CountryDisplay value={opportunity.country} />
							</div>
						</div>
						<div>
							<Label className="text-xs text-muted-foreground">Value</Label>
							<p className="text-sm font-medium">
								{formatCurrency(opportunity.value || 0, opportunity.bidCurrency || "USD")}
							</p>
						</div>
						<div>
							<Label className="text-xs text-muted-foreground">Contact</Label>
							<p className="text-sm font-medium">{opportunity.contact || "-"}</p>
						</div>
						<div>
							<Label className="text-xs text-muted-foreground">Urgency</Label>
							<div className="mt-1">
								<Badge variant={getUrgencyBadgeVariant(opportunity.urgency)}>
									{getUrgencyLabel(opportunity.urgency)}
								</Badge>
							</div>
						</div>
						<div>
							<Label className="text-xs text-muted-foreground">Decision</Label>
							<div className="mt-1">
								<Badge variant={getDecisionBadgeVariant(opportunity.decision)}>
									{getDecisionLabel(opportunity.decision)}
								</Badge>
							</div>
						</div>
						<div className="md:col-span-2">
							<Label className="text-xs text-muted-foreground">Description</Label>
							<p className="text-sm text-muted-foreground">{opportunity.description || "-"}</p>
						</div>
					</div>
				</CardContent>
			</Card>

			<div className="grid gap-6 lg:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle>Technical Proposal</CardTitle>
						<CardDescription>Technical approach, methodology, and compliance details</CardDescription>
					</CardHeader>
					<CardContent className="space-y-4">
						<div className="space-y-2">
							<Label>Status</Label>
							<Select
								value={form.technicalStatus}
								onValueChange={(value: ProposalStatus) => setForm((prev) => ({ ...prev, technicalStatus: value }))}
							>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{proposalStatusOptions.map((status) => (
										<SelectItem key={status} value={status}>
											{formatLabel(status)}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="space-y-2">
							<Label>Content</Label>
							<Textarea
								value={form.technicalProposal}
								onChange={(e) => setForm((prev) => ({ ...prev, technicalProposal: e.target.value }))}
								placeholder="Enter technical proposal content..."
								className="min-h-[220px]"
							/>
						</div>
						<DocumentAttachmentField
							label="Technical Attachment"
							fileData={form.technicalAttachment}
							fileName={form.technicalAttachmentName}
							viewerId={`${opportunityId}-technical`}
							defaultName="technical-proposal"
							editable
							onChange={({ fileData, fileName }) =>
								setForm((prev) => ({
									...prev,
									technicalAttachment: fileData,
									technicalAttachmentName: fileName,
								}))
							}
						/>
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>Financial Proposal</CardTitle>
						<CardDescription>Budget breakdown, pricing, and financial assumptions</CardDescription>
					</CardHeader>
					<CardContent className="space-y-4">
						<div className="space-y-2">
							<Label>Status</Label>
							<Select
								value={form.financialStatus}
								onValueChange={(value: ProposalStatus) => setForm((prev) => ({ ...prev, financialStatus: value }))}
							>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{proposalStatusOptions.map((status) => (
										<SelectItem key={status} value={status}>
											{formatLabel(status)}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="space-y-2">
							<Label>Content</Label>
							<Textarea
								value={form.financialProposal}
								onChange={(e) => setForm((prev) => ({ ...prev, financialProposal: e.target.value }))}
								placeholder="Enter financial proposal content..."
								className="min-h-[220px]"
							/>
						</div>
						<DocumentAttachmentField
							label="Financial Attachment"
							fileData={form.financialAttachment}
							fileName={form.financialAttachmentName}
							viewerId={`${opportunityId}-financial`}
							defaultName="financial-proposal"
							editable
							onChange={({ fileData, fileName }) =>
								setForm((prev) => ({
									...prev,
									financialAttachment: fileData,
									financialAttachmentName: fileName,
								}))
							}
						/>
					</CardContent>
				</Card>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>Proposal Decision</CardTitle>
					<CardDescription>Track proposal outcome and implementation planning dates</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="grid gap-4 md:grid-cols-3">
						<div className="space-y-2">
							<Label>Decision</Label>
							<Select
								value={form.decision}
								onValueChange={(value: ProposalDecision) => {
									if (value === "won" && !canSelectWon) {
										toast.error("Technical and financial proposals must be approved before selecting Won");
										return;
									}
									setForm((prev) => ({ ...prev, decision: value }));
								}}
							>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{proposalDecisionOptions.map((decision) => (
										<SelectItem key={decision} value={decision} disabled={decision === "won" && !canSelectWon}>
											{formatLabel(decision)}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="space-y-2">
							<Label>Implementation Start</Label>
							<Input
								type="date"
								value={form.implementationStartDate || ""}
								onChange={(e) =>
									setForm((prev) => ({
										...prev,
										implementationStartDate: e.target.value,
									}))
								}
							/>
						</div>
						<div className="space-y-2">
							<Label>Implementation Due</Label>
							<Input
								type="date"
								value={form.implementationDueDate || ""}
								onChange={(e) =>
									setForm((prev) => ({
										...prev,
										implementationDueDate: e.target.value,
									}))
								}
							/>
						</div>
					</div>
					<div className="flex justify-end">
						<Button onClick={handleSave} disabled={isSaving}>
							<Icon icon="solar:diskette-bold-duotone" className="mr-2 h-4 w-4" />
							{isSaving ? "Saving..." : "Save Proposal"}
						</Button>
					</div>
				</CardContent>
			</Card>
		</div>
	);
}
