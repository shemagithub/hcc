import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { DocumentAttachmentField } from "@/components/document-attachment/attachment-field";
import { ContractApprovalTimeline } from "@/components/contracts/approval-timeline";
import { Icon } from "@/components/icon";
import contractService, { type Contract } from "@/api/services/contractService";
import projectService, { type Project } from "@/api/services/projectService";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Textarea } from "@/ui/textarea";
import { Text } from "@/ui/typography";
import { getApprovalStatusLabel } from "@/utils/contract-approval";
import { useContractBasePath } from "@/hooks/use-contract-base-path";
import { toast } from "sonner";

function formatCurrency(amount: number, currency = "USD") {
	return new Intl.NumberFormat("en-US", {
		style: "currency",
		currency,
		minimumFractionDigits: 0,
	}).format(amount);
}

export default function ContractDetailPage() {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const basePath = useContractBasePath();
	const [contract, setContract] = useState<Contract | null>(null);
	const [form, setForm] = useState<Partial<Contract>>({});
	const [projects, setProjects] = useState<Project[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [isSaving, setIsSaving] = useState(false);
	const [rejectReason, setRejectReason] = useState("");
	const [showReject, setShowReject] = useState(false);

	const canEdit = contract?.permissions?.canEdit ?? true;
	const canSubmit = contract?.permissions?.canSubmit ?? false;
	const canApprove = contract?.permissions?.canApprove ?? false;
	const canApproveAll = contract?.permissions?.canApproveAll ?? false;

	useEffect(() => {
		if (id) {
			void loadContract(id);
			void loadProjects();
		}
	}, [id]);

	const loadProjects = async () => {
		try {
			const response = await projectService.getProjects({ limit: 200 });
			setProjects(response.data || []);
		} catch {
			setProjects([]);
		}
	};

	const loadContract = async (contractId: string) => {
		setIsLoading(true);
		try {
			const data = await contractService.getContractById(contractId);
			setContract(data);
			setForm(data);
		} catch (error: any) {
			console.error("Error loading contract:", error);
			toast.error(error.message || "Failed to load contract");
			navigate(basePath);
		} finally {
			setIsLoading(false);
		}
	};

	const handleSave = async () => {
		if (!id || !form.title || !form.clientName || !form.startDate || !form.endDate) {
			toast.error("Title, client, start date, and end date are required");
			return;
		}

		setIsSaving(true);
		try {
			const updated = await contractService.updateContract(id, {
				title: form.title,
				clientName: form.clientName,
				totalValue: Number(form.totalValue) || 0,
				currency: form.currency || "USD",
				startDate: form.startDate,
				endDate: form.endDate,
				paymentTerms: form.paymentTerms,
				renewalStatus: form.renewalStatus,
				projectId: form.projectId,
				contractDocument: form.contractDocument,
				contractDocumentName: form.contractDocumentName,
				supportingDocument: form.supportingDocument,
				supportingDocumentName: form.supportingDocumentName,
				technicalAttachment: form.technicalAttachment,
				technicalAttachmentName: form.technicalAttachmentName,
				financialAttachment: form.financialAttachment,
				financialAttachmentName: form.financialAttachmentName,
			});
			setContract(updated);
			setForm(updated);
			toast.success("Contract saved successfully");
		} catch (error: any) {
			toast.error(error.message || "Failed to save contract");
		} finally {
			setIsSaving(false);
		}
	};

	const handleSubmit = async () => {
		if (!id) return;
		setIsSaving(true);
		try {
			if (canEdit) {
				await contractService.updateContract(id, {
					title: form.title,
					clientName: form.clientName,
					totalValue: Number(form.totalValue) || 0,
					currency: form.currency || "USD",
					startDate: form.startDate,
					endDate: form.endDate,
					paymentTerms: form.paymentTerms,
					projectId: form.projectId,
					contractDocument: form.contractDocument,
					contractDocumentName: form.contractDocumentName,
					supportingDocument: form.supportingDocument,
					supportingDocumentName: form.supportingDocumentName,
					technicalAttachment: form.technicalAttachment,
					technicalAttachmentName: form.technicalAttachmentName,
					financialAttachment: form.financialAttachment,
					financialAttachmentName: form.financialAttachmentName,
				});
			}
			const updated = await contractService.submitContractForApproval(id);
			setContract(updated);
			setForm(updated);
			toast.success("Contract submitted for approval");
		} catch (error: any) {
			toast.error(error.message || "Failed to submit contract");
		} finally {
			setIsSaving(false);
		}
	};

	const handleApproveAll = async () => {
		if (!id) return;
		setIsSaving(true);
		try {
			const updated = await contractService.approveAllContractSteps(id);
			setContract(updated);
			setForm(updated);
			toast.success(
				updated.approvalStatus === "approved"
					? "Contract approved through all steps. Project management started."
					: "Approval steps completed",
			);
		} catch (error: any) {
			toast.error(error.message || "Failed to approve all steps");
		} finally {
			setIsSaving(false);
		}
	};

	const handleApprove = async () => {
		if (!id) return;
		setIsSaving(true);
		try {
			const updated = await contractService.approveContractStep(id);
			setContract(updated);
			setForm(updated);
			if (updated.approvalStatus === "approved" && updated.implementationId) {
				toast.success("Contract approved. Proposal saved to project and project management workflow started.");
			} else {
				toast.success("Approval recorded");
			}
		} catch (error: any) {
			toast.error(error.message || "Failed to approve contract");
		} finally {
			setIsSaving(false);
		}
	};

	const handleReject = async () => {
		if (!id || !rejectReason.trim()) {
			toast.error("Rejection reason is required");
			return;
		}
		setIsSaving(true);
		try {
			const updated = await contractService.rejectContractStep(id, rejectReason.trim());
			setContract(updated);
			setForm(updated);
			setShowReject(false);
			setRejectReason("");
			toast.success("Contract rejected");
		} catch (error: any) {
			toast.error(error.message || "Failed to reject contract");
		} finally {
			setIsSaving(false);
		}
	};

	if (isLoading || !contract) {
		return (
			<div className="flex min-h-[320px] items-center justify-center text-muted-foreground">Loading contract...</div>
		);
	}

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between gap-4">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Contract Management</h1>
					<Text className="mt-1 text-gray-600">
						{contract.contractId} · {contract.title}
					</Text>
				</div>
				<div className="flex items-center gap-2">
					<Badge variant="secondary">{getApprovalStatusLabel(contract.approvalStatus)}</Badge>
					<Badge variant={contract.status === "active" ? "default" : "outline"}>{contract.status}</Badge>
					<Button variant="outline" onClick={() => navigate(`${basePath}/approvals`)}>
						Approval Queue
					</Button>
					<Button variant="outline" onClick={() => navigate(basePath)}>
						<Icon icon="solar:arrow-left-bold-duotone" className="mr-2 h-4 w-4" />
						Back
					</Button>
				</div>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>Approval Workflow</CardTitle>
					<CardDescription>
						Project Manager → Finance → Director. SuperAdmin can approve every step or complete the full workflow in one
						action.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					<ContractApprovalTimeline contract={contract} />
					<div className="flex flex-wrap gap-2">
						{canSubmit && (
							<Button onClick={() => void handleSubmit()} disabled={isSaving}>
								Submit for Approval
							</Button>
						)}
						{canApproveAll && (
							<Button variant="secondary" onClick={() => void handleApproveAll()} disabled={isSaving}>
								Approve All Steps
							</Button>
						)}
						{canApprove && (
							<>
								<Button onClick={() => void handleApprove()} disabled={isSaving}>
									Approve Step
								</Button>
								<Button variant="destructive" onClick={() => setShowReject((value) => !value)} disabled={isSaving}>
									Reject
								</Button>
							</>
						)}
					</div>
					{showReject && (
						<div className="space-y-2 rounded-lg border p-4">
							<Label>Rejection reason</Label>
							<Textarea
								value={rejectReason}
								onChange={(e) => setRejectReason(e.target.value)}
								placeholder="Explain what must be revised before resubmission"
							/>
							<Button variant="destructive" onClick={() => void handleReject()} disabled={isSaving}>
								Confirm Rejection
							</Button>
						</div>
					)}
				</CardContent>
			</Card>

			{contract.approvalStatus === "approved" && (contract.implementationId || contract.projectId) && (
				<Card className="border-green-200 bg-green-50/50">
					<CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
						<div>
							<Text className="font-medium text-green-900">Project management started</Text>
							<Text variant="body2" className="text-muted-foreground">
								Proposal details, milestones, tasks, and documents were saved to the linked project. You can manage all
								phases from Project Implementation.
							</Text>
						</div>
						<div className="flex flex-wrap gap-2">
							<Button variant="outline" onClick={() => navigate("/projects/implementation")}>
								<Icon icon="solar:rocket-2-bold-duotone" className="mr-2 h-4 w-4" />
								Project Implementation
							</Button>
							{contract.projectId && (
								<Button onClick={() => navigate(`/projects/${contract.projectId}`)}>
									<Icon icon="solar:settings-bold-duotone" className="mr-2 h-4 w-4" />
									Manage Project
								</Button>
							)}
							{contract.opportunityId && (
								<Button variant="outline" onClick={() => navigate(`/projects/proposals/${contract.opportunityId}`)}>
									View Proposal
								</Button>
							)}
						</div>
					</CardContent>
				</Card>
			)}

			{contract.opportunityId && (
				<Card className="border-blue-200 bg-blue-50/40">
					<CardContent className="flex items-center justify-between gap-4 py-4">
						<div>
							<Text className="font-medium">Created from won proposal</Text>
							<Text variant="body2" className="text-muted-foreground">
								This contract was generated when the linked proposal was marked as Won.
							</Text>
						</div>
						<Button variant="outline" onClick={() => navigate(`/projects/proposals/${contract.opportunityId}`)}>
							View Proposal
						</Button>
					</CardContent>
				</Card>
			)}

			<Card>
				<CardHeader>
					<CardTitle>Contract Details</CardTitle>
					<CardDescription>
						Contracts from won proposals are linked automatically. Other contracts can be linked to an existing project
						before approval; implementation is created when the contract is fully approved.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="grid gap-4 md:grid-cols-2">
						<div className="space-y-2 md:col-span-2">
							<Label>Linked Project</Label>
							<Select
								value={form.projectId ? String(form.projectId) : "none"}
								onValueChange={(value) =>
									setForm((prev) => ({
										...prev,
										projectId: value === "none" ? undefined : Number(value),
									}))
								}
								disabled={!canEdit}
							>
								<SelectTrigger>
									<SelectValue placeholder="Select project" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="none">No project linked</SelectItem>
									{projects.map((project) => (
										<SelectItem key={project.dbId || project.id} value={String(project.dbId || project.id)}>
											{project.name} · {project.client}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="space-y-2">
							<Label>Title</Label>
							<Input
								value={form.title || ""}
								disabled={!canEdit}
								onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
							/>
						</div>
						<div className="space-y-2">
							<Label>Client</Label>
							<Input
								value={form.clientName || ""}
								disabled={!canEdit}
								onChange={(e) => setForm((prev) => ({ ...prev, clientName: e.target.value }))}
							/>
						</div>
						<div className="space-y-2">
							<Label>Total Value</Label>
							<Input
								type="number"
								min={0}
								disabled={!canEdit}
								value={form.totalValue ?? 0}
								onChange={(e) => setForm((prev) => ({ ...prev, totalValue: Number(e.target.value) }))}
							/>
						</div>
						<div className="space-y-2">
							<Label>Currency</Label>
							<Input
								value={form.currency || "USD"}
								disabled={!canEdit}
								onChange={(e) => setForm((prev) => ({ ...prev, currency: e.target.value }))}
							/>
						</div>
						<div className="space-y-2">
							<Label>Start Date</Label>
							<Input
								type="date"
								disabled={!canEdit}
								value={form.startDate || ""}
								onChange={(e) => setForm((prev) => ({ ...prev, startDate: e.target.value }))}
							/>
						</div>
						<div className="space-y-2">
							<Label>End Date</Label>
							<Input
								type="date"
								disabled={!canEdit}
								value={form.endDate || ""}
								onChange={(e) => setForm((prev) => ({ ...prev, endDate: e.target.value }))}
							/>
						</div>
					</div>
					<div className="space-y-2">
						<Label>Payment Terms</Label>
						<Textarea
							disabled={!canEdit}
							value={form.paymentTerms || ""}
							onChange={(e) => setForm((prev) => ({ ...prev, paymentTerms: e.target.value }))}
						/>
					</div>
					<div className="rounded-lg border bg-muted/30 p-4">
						<Text className="text-sm text-muted-foreground">
							Contract value: {formatCurrency(form.totalValue || 0, form.currency || "USD")}
						</Text>
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Contract Documents</CardTitle>
				</CardHeader>
				<CardContent className="grid gap-6 lg:grid-cols-2">
					<DocumentAttachmentField
						label="Signed Contract"
						fileData={form.contractDocument}
						fileName={form.contractDocumentName}
						viewerId={`contract-${id}-main`}
						defaultName="signed-contract"
						editable={canEdit}
						onChange={({ fileData, fileName }) =>
							setForm((prev) => ({
								...prev,
								contractDocument: fileData,
								contractDocumentName: fileName,
							}))
						}
					/>
					<DocumentAttachmentField
						label="Supporting Document"
						fileData={form.supportingDocument}
						fileName={form.supportingDocumentName}
						viewerId={`contract-${id}-support`}
						defaultName="supporting-document"
						editable={canEdit}
						onChange={({ fileData, fileName }) =>
							setForm((prev) => ({
								...prev,
								supportingDocument: fileData,
								supportingDocumentName: fileName,
							}))
						}
					/>
					<DocumentAttachmentField
						label="Technical Proposal"
						fileData={form.technicalAttachment}
						fileName={form.technicalAttachmentName}
						viewerId={`contract-${id}-technical`}
						defaultName="technical-proposal"
						editable={canEdit}
						onChange={({ fileData, fileName }) =>
							setForm((prev) => ({
								...prev,
								technicalAttachment: fileData,
								technicalAttachmentName: fileName,
							}))
						}
					/>
					<DocumentAttachmentField
						label="Financial Proposal"
						fileData={form.financialAttachment}
						fileName={form.financialAttachmentName}
						viewerId={`contract-${id}-financial`}
						defaultName="financial-proposal"
						editable={canEdit}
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

			{canEdit && (
				<div className="flex justify-end">
					<Button onClick={() => void handleSave()} disabled={isSaving}>
						<Icon icon="solar:diskette-bold-duotone" className="mr-2 h-4 w-4" />
						{isSaving ? "Saving..." : "Save Contract"}
					</Button>
				</div>
			)}
		</div>
	);
}
