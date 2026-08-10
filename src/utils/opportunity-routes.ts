export function getEOIManagePath(eoiId: string | number) {
	return `/projects/eoi/${encodeURIComponent(String(eoiId))}?tab=edit`;
}

export function getProposalManagePath(opportunityId: string | number) {
	return `/projects/proposals/${encodeURIComponent(String(opportunityId))}`;
}
