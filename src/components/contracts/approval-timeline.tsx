import { Badge } from "@/ui/badge";
import { Icon } from "@/components/icon";
import { Text } from "@/ui/typography";
import type { Contract } from "@/api/services/contractService";
import { APPROVAL_STEPS, getApprovalStatusLabel, getLaneStatusLabel, getStepLabel } from "@/utils/contract-approval";

function laneBadgeVariant(status?: string) {
	switch (status) {
		case "approved":
			return "default" as const;
		case "submitted":
			return "secondary" as const;
		case "rejected":
			return "destructive" as const;
		default:
			return "outline" as const;
	}
}

export function ContractApprovalTimeline({ contract }: { contract: Contract }) {
	const currentStep = contract.currentApprovalStep || "none";

	return (
		<div className="space-y-4">
			<div className="flex flex-wrap items-center gap-2">
				<Badge variant={contract.approvalStatus === "approved" ? "default" : "secondary"}>
					{getApprovalStatusLabel(contract.approvalStatus)}
				</Badge>
				{contract.approvalStatus === "in_review" && (
					<Text variant="body2" className="text-muted-foreground">
						Current step: {getStepLabel(currentStep)}
					</Text>
				)}
			</div>

			<div className="grid gap-3 md:grid-cols-3">
				{APPROVAL_STEPS.map((step, index) => {
					const status = contract[step.statusKey];
					const isCurrent = currentStep === step.key;
					const actor = contract[step.actorKey];
					const actedAt = contract[step.dateKey];

					return (
						<div key={step.key} className={`rounded-lg border p-4 ${isCurrent ? "border-primary bg-primary/5" : ""}`}>
							<div className="mb-2 flex items-center justify-between gap-2">
								<div className="flex items-center gap-2">
									<div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-xs font-semibold">
										{index + 1}
									</div>
									<Text className="font-medium">{step.label}</Text>
								</div>
								{isCurrent && contract.approvalStatus === "in_review" && (
									<Icon icon="solar:clock-circle-bold-duotone" className="text-primary" size={18} />
								)}
							</div>
							<Badge variant={laneBadgeVariant(status)}>{getLaneStatusLabel(status)}</Badge>
							{actor && (
								<Text variant="body2" className="mt-2 text-muted-foreground">
									By {actor}
									{actedAt ? ` · ${new Date(actedAt).toLocaleString()}` : ""}
								</Text>
							)}
						</div>
					);
				})}
			</div>

			{contract.rejectionReason && (
				<div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4">
					<Text className="font-medium text-destructive">Rejection reason</Text>
					<Text variant="body2" className="mt-1 text-muted-foreground">
						{contract.rejectionReason}
					</Text>
					{contract.rejectedByName && (
						<Text variant="body2" className="mt-2 text-muted-foreground">
							Rejected by {contract.rejectedByName}
							{contract.rejectedAt ? ` · ${new Date(contract.rejectedAt).toLocaleString()}` : ""}
						</Text>
					)}
				</div>
			)}
		</div>
	);
}
