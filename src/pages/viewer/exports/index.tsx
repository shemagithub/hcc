import { useCallback, useState } from "react";
import { useNavigate } from "react-router";
import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Text } from "@/ui/typography";
import { toast } from "sonner";
import projectTeamService, { type ProjectTeamWorkspace } from "@/api/services/projectTeamService";
import projectReportService from "@/api/services/projectReportService";
import { useDashboardRefresh } from "@/hooks/use-dashboard-refresh";
import { portalPath, usePortalBasePath } from "@/hooks/use-portal-base-path";

export default function ViewerExportsPage() {
	const navigate = useNavigate();
	const portalBase = usePortalBasePath();
	const [workspace, setWorkspace] = useState<ProjectTeamWorkspace | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [exportingKey, setExportingKey] = useState<string | null>(null);

	const loadWorkspace = useCallback(async () => {
		try {
			setIsLoading(true);
			const response = await projectTeamService.getWorkspace();
			if (response.success && response.data) {
				setWorkspace(response.data);
			}
		} catch (error) {
			console.error("Error loading projects for export:", error);
			toast.error("Failed to load your assigned projects");
		} finally {
			setIsLoading(false);
		}
	}, []);

	useDashboardRefresh(loadWorkspace);

	const projects = workspace?.projects || [];

	const handleExport = async (projectId: number, projectName: string, format: "pdf" | "csv") => {
		const key = `${projectId}-${format}`;
		setExportingKey(key);
		try {
			await projectReportService.downloadReport(
				"implementation",
				format === "pdf" ? "pdf" : "csv",
				{ projectId },
				`${projectName.replace(/\s+/g, "-").toLowerCase()}-implementation.${format === "pdf" ? "pdf" : "csv"}`,
			);
			toast.success(`${format.toUpperCase()} report downloaded`);
		} catch (error: unknown) {
			const message = error instanceof Error ? error.message : "Export failed";
			toast.error(message);
		} finally {
			setExportingKey(null);
		}
	};

	return (
		<div className="space-y-6">
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Export Reports</h1>
					<Text className="mt-1 text-gray-600">Download implementation reports for your assigned projects</Text>
				</div>
				<Badge variant="secondary" className="w-fit bg-amber-100 text-amber-900">
					<Icon icon="solar:download-bold-duotone" size={16} className="mr-1" />
					Export Access
				</Badge>
			</div>

			{isLoading && !workspace ? (
				<div className="py-16 text-center text-muted-foreground">Loading projects...</div>
			) : projects.length === 0 ? (
				<Card>
					<CardContent className="py-12 text-center text-muted-foreground">
						No assigned projects available for export.
					</CardContent>
				</Card>
			) : (
				<div className="space-y-4">
					{projects.map((project) => {
						const projectId = Number(project.dbId || project.id);
						const pdfKey = `${projectId}-pdf`;
						const csvKey = `${projectId}-csv`;

						return (
							<Card key={projectId}>
								<CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
									<div>
										<CardTitle className="text-lg">{project.name}</CardTitle>
										<Text variant="body2" className="text-muted-foreground">
											{project.client} · {project.status?.replace(/_/g, " ")}
										</Text>
									</div>
									<Button
										variant="ghost"
										size="sm"
										onClick={() => navigate(portalPath(portalBase, `/implementation/${projectId}`))}
									>
										View project
										<Icon icon="solar:arrow-right-linear" size={16} className="ml-1" />
									</Button>
								</CardHeader>
								<CardContent className="flex flex-wrap gap-2">
									<Button
										variant="outline"
										disabled={exportingKey === pdfKey}
										onClick={() => void handleExport(projectId, project.name, "pdf")}
									>
										{exportingKey === pdfKey ? (
											<Icon icon="solar:loading-circle-bold-duotone" size={18} className="mr-2 animate-spin" />
										) : (
											<Icon icon="solar:file-text-bold-duotone" size={18} className="mr-2" />
										)}
										Export PDF
									</Button>
									<Button
										variant="outline"
										disabled={exportingKey === csvKey}
										onClick={() => void handleExport(projectId, project.name, "csv")}
									>
										{exportingKey === csvKey ? (
											<Icon icon="solar:loading-circle-bold-duotone" size={18} className="mr-2 animate-spin" />
										) : (
											<Icon icon="solar:document-bold-duotone" size={18} className="mr-2" />
										)}
										Export CSV
									</Button>
								</CardContent>
							</Card>
						);
					})}
				</div>
			)}
		</div>
	);
}
