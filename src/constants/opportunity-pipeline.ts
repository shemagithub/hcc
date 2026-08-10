export type OpportunityPipelineStage = "eoi" | "proposal";

export function getOpportunityPipelineStage(status?: string | null): OpportunityPipelineStage | null {
	if (status === "qualified") return "eoi";
	if (status === "proposal") return "proposal";
	return null;
}

export const PIPELINE_STAGE_LABELS: Record<OpportunityPipelineStage, string> = {
	eoi: "Expression of Interest",
	proposal: "Proposal",
};
