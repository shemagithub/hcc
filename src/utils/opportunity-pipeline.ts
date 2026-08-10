import type { Opportunity } from "@/api/services/opportunityService";
import type { OpportunityPipelineStage } from "@/constants/opportunity-pipeline";

export function hasLinkedEOI(opportunity: Opportunity) {
	return Boolean(opportunity.linkedEoiId || opportunity.linkedEoiDbId);
}

export function hasLinkedProposal(opportunity: Opportunity) {
	return Boolean(opportunity.hasProposal || opportunity.status === "proposal");
}

export function isInEOIStage(opportunity: Opportunity) {
	return hasLinkedEOI(opportunity) || opportunity.status === "qualified";
}

export function isInProposalStage(opportunity: Opportunity) {
	return hasLinkedProposal(opportunity);
}

export function getActivePipelineStage(opportunity: Opportunity): OpportunityPipelineStage | null {
	if (isInProposalStage(opportunity)) return "proposal";
	if (isInEOIStage(opportunity)) return "eoi";
	return null;
}

export function getOpportunityRecordId(opportunity: Opportunity) {
	return opportunity.dbId || opportunity.id;
}

export function getOpportunityRowKey(opportunity: Opportunity) {
	return String(getOpportunityRecordId(opportunity));
}

export const opportunityDefaultHoverCellClass = "transition-colors group-hover:bg-muted/60";

export const opportunityPipelineHoverCellClass = "transition-colors group-hover:bg-green-500/10";

export const opportunityActionCellClass = "bg-background group-hover:bg-background";

export function getOpportunityRowHoverCellClass(pipelineStage: OpportunityPipelineStage | null) {
	return pipelineStage ? opportunityPipelineHoverCellClass : opportunityDefaultHoverCellClass;
}

export const opportunityPipelineBadgeClass = "border-green-600/40 bg-green-500/15 text-green-800 dark:text-green-300";
