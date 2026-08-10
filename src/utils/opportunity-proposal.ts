import type { ProposalDecision, ProposalStatus } from "@/api/services/opportunityProposalService";

export function normalizeProposalDecision(decision: string | null | undefined): ProposalDecision {
	if (decision === "awarded" || decision === "won") return "won";
	if (decision === "pending" || decision === "under_review" || decision === "rejected" || decision === "cancelled") {
		return decision;
	}
	return "pending";
}

export function canSelectProposalWon(technicalStatus: ProposalStatus, financialStatus: ProposalStatus) {
	return technicalStatus === "approved" && financialStatus === "approved";
}
