import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { ContractApprovalTimeline } from "@/components/contracts/approval-timeline";
import { Icon } from "@/components/icon";
import contractService, { type Contract } from "@/api/services/contractService";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Text } from "@/ui/typography";
import { getApprovalStatusLabel } from "@/utils/contract-approval";
import { portalPath, usePortalBasePath } from "@/hooks/use-portal-base-path";
import { toast } from "sonner";

function formatCurrency(amount: number, currency = "USD") {
	return new Intl.NumberFormat("en-US", {
		style: "currency",
		currency,
		minimumFractionDigits: 0,
	}).format(amount);
}

function downloadAttachment(data: string | null | undefined, filename: string) {
	if (!data) {
		toast.error("No document available to download");
		return;
	}
	const href = data.startsWith("data:") ? data : `data:application/octet-stream;base64,${data}`;
	const anchor = document.createElement("a");
	anchor.href = href;
	anchor.download = filename;
	document.body.appendChild(anchor);
	anchor.click();
	document.body.removeChild(anchor);
}

const ATTACHMENTS: Array<{
	key: keyof Contract;
	nameKey: keyof Contract;
	label: string;
}> = [
	{ key: "contractDocument", nameKey: "contractDocumentName", label: "Contract Document" },
	{ key: "supportingDocument", nameKey: "supportingDocumentName", label: "Supporting Document" },
	{ key: "technicalAttachment", nameKey: "technicalAttachmentName", label: "Technical Attachment" },
	{ key: "financialAttachment", nameKey: "financialAttachmentName", label: "Financial Attachment" },
];

export default function ViewerContractDetailPage() {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const portalBase = usePortalBasePath();
	const [contract, setContract] = useState<Contract | null>(null);
	const [isLoading, setIsLoading] = useState(true);

	useEffect(() => {
		if (!id) return;
		void loadContract(id);
	}, [id]);

	const loadContract = async (contractId: string) => {
		setIsLoading(true);
		try {
			const data = await contractService.getContractById(contractId);
			setContract(data);
		} catch (error: unknown) {
			console.error("Error loading contract:", error);
			const message = error instanceof Error ? error.message : "Failed to load contract";
			toast.error(message);
			navigate(portalPath(portalBase, "/contracts"));
		} finally {
			setIsLoading(false);
		}
	};

	if (isLoading || !contract) {
		return (
			<div className="flex min-h-[320px] items-center justify-center text-muted-foreground">Loading contract...</div>
		);
	}

	return (
		<div className="space-y-6">
			<div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">{contract.title}</h1>
					<Text className="mt-1 text-gray-600">
						{contract.contractId} · {contract.clientName}
					</Text>
				</div>
				<div className="flex flex-wrap items-center gap-2">
					<Badge variant="secondary" className="bg-amber-100 text-amber-900">
						<Icon icon="solar:eye-bold-duotone" size={14} className="mr-1" />
						View Only
					</Badge>
					<Badge variant="secondary">{getApprovalStatusLabel(contract.approvalStatus)}</Badge>
					<Badge variant={contract.status === "active" ? "default" : "outline"}>{contract.status}</Badge>
					<Button variant="outline" onClick={() => navigate(portalPath(portalBase, "/contracts"))}>
						<Icon icon="solar:arrow-left-bold-duotone" className="mr-2 h-4 w-4" />
						Back
					</Button>
				</div>
			</div>

			<div className="grid gap-6 lg:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle>Contract Details</CardTitle>
					</CardHeader>
					<CardContent className="space-y-3 text-sm">
						<div className="flex justify-between gap-4">
							<span className="text-muted-foreground">Project</span>
							<span className="font-medium text-right">{contract.projectName || "—"}</span>
						</div>
						<div className="flex justify-between gap-4">
							<span className="text-muted-foreground">Total Value</span>
							<span className="font-medium">{formatCurrency(contract.totalValue || 0, contract.currency)}</span>
						</div>
						<div className="flex justify-between gap-4">
							<span className="text-muted-foreground">Start Date</span>
							<span className="font-medium">{contract.startDate || "—"}</span>
						</div>
						<div className="flex justify-between gap-4">
							<span className="text-muted-foreground">End Date</span>
							<span className="font-medium">{contract.endDate || "—"}</span>
						</div>
						<div className="flex justify-between gap-4">
							<span className="text-muted-foreground">Payment Terms</span>
							<span className="font-medium text-right">{contract.paymentTerms || "—"}</span>
						</div>
						<div className="flex justify-between gap-4">
							<span className="text-muted-foreground">Renewal</span>
							<span className="font-medium">{contract.renewalStatus || "none"}</span>
						</div>
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>Documents</CardTitle>
						<CardDescription>Download contract files attached to this record</CardDescription>
					</CardHeader>
					<CardContent className="space-y-3">
						{ATTACHMENTS.map(({ key, nameKey, label }) => {
							const data = contract[key] as string | null | undefined;
							const name = (contract[nameKey] as string | null | undefined) || `${label}.pdf`;
							const hasFile = Boolean(data);

							return (
								<div key={key} className="flex items-center justify-between rounded-lg border px-3 py-2">
									<div className="flex items-center gap-2">
										<Icon icon="solar:document-bold-duotone" size={20} className="text-muted-foreground" />
										<span className="text-sm font-medium">{label}</span>
									</div>
									{hasFile && data ? (
										<Button size="sm" variant="outline" onClick={() => downloadAttachment(data, name)}>
											<Icon icon="solar:download-bold-duotone" size={16} className="mr-1" />
											Download
										</Button>
									) : (
										<span className="text-xs text-muted-foreground">Not attached</span>
									)}
								</div>
							);
						})}
					</CardContent>
				</Card>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>Approval Workflow</CardTitle>
					<CardDescription>Current approval status for this contract</CardDescription>
				</CardHeader>
				<CardContent>
					<ContractApprovalTimeline contract={contract} />
				</CardContent>
			</Card>
		</div>
	);
}
