import { useCallback, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import opportunityService, { type Opportunity } from "@/api/services/opportunityService";
import {
	getOpportunityRecordId,
	getOpportunityRowKey,
	hasLinkedEOI,
	hasLinkedProposal,
} from "@/utils/opportunity-pipeline";
import { getEOIManagePath, getProposalManagePath } from "@/utils/opportunity-routes";

export function useOpportunityPipelineActions(reloadOpportunities: () => Promise<void>) {
	const navigate = useNavigate();
	const [pipelineLoadingId, setPipelineLoadingId] = useState<string | null>(null);

	const handleEOIAction = useCallback(
		async (opportunity: Opportunity) => {
			const recordId = getOpportunityRecordId(opportunity);
			const rowKey = getOpportunityRowKey(opportunity);
			if (!recordId) return;

			if (hasLinkedEOI(opportunity)) {
				navigate(getEOIManagePath(opportunity.linkedEoiDbId || opportunity.linkedEoiId!));
				return;
			}

			setPipelineLoadingId(rowKey);
			try {
				const response = await opportunityService.ensureOpportunityEOI(recordId);
				const payload = response.data ?? response;
				const eoi = payload.eoi;
				if (!eoi?.id && !eoi?.dbId) {
					throw new Error("Invalid EOI response from server");
				}
				toast.success(
					response.message || (payload.created ? "Expression of interest created" : "Opening expression of interest"),
				);
				await reloadOpportunities();
				navigate(getEOIManagePath(eoi.dbId || eoi.id));
			} catch (error: any) {
				console.error("Error creating expression of interest:", error);
				toast.error(error.message || "Failed to create expression of interest");
			} finally {
				setPipelineLoadingId(null);
			}
		},
		[navigate, reloadOpportunities],
	);

	const handleProposalAction = useCallback(
		async (opportunity: Opportunity) => {
			const recordId = getOpportunityRecordId(opportunity);
			const rowKey = getOpportunityRowKey(opportunity);
			if (!recordId) return;

			if (hasLinkedProposal(opportunity)) {
				navigate(getProposalManagePath(recordId));
				return;
			}

			setPipelineLoadingId(rowKey);
			try {
				const response = await opportunityService.ensureOpportunityProposal(recordId);
				const payload = response.data ?? response;
				toast.success(response.message || (payload.created ? "Proposal created" : "Opening proposal"));
				await reloadOpportunities();
				navigate(getProposalManagePath(recordId));
			} catch (error: any) {
				console.error("Error creating proposal:", error);
				toast.error(error.message || "Failed to create proposal");
			} finally {
				setPipelineLoadingId(null);
			}
		},
		[navigate, reloadOpportunities],
	);

	return {
		pipelineLoadingId,
		handleEOIAction,
		handleProposalAction,
		hasLinkedEOI,
		hasLinkedProposal,
	};
}
