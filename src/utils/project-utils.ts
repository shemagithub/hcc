import type { Project } from "@/api/services/projectService";

export function resolveProjectDbId(projectData?: Project | null) {
	if (!projectData) return null;
	if (projectData.dbId) return projectData.dbId;
	const parsed = parseInt(String(projectData.id || ""), 10);
	return Number.isNaN(parsed) ? null : parsed;
}

/** ID used in implementation routes (project code or numeric id). */
export function resolveProjectRouteId(projectData?: Project | null) {
	if (!projectData) return null;
	if (projectData.id) return String(projectData.id);
	if (projectData.dbId) return String(projectData.dbId);
	return null;
}
