import { useCallback, useState } from "react";
import { useNavigate } from "react-router";
import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Text } from "@/ui/typography";
import { toast } from "sonner";
import { useStaffInfo } from "@/store/staffStore";
import projectTeamService, { type ProjectTeamWorkspace } from "@/api/services/projectTeamService";
import { getRoleCapabilities } from "@/constants/project-team";
import { useDashboardRefresh } from "@/hooks/use-dashboard-refresh";
import { portalPath, usePortalBasePath } from "@/hooks/use-portal-base-path";

export default function ViewerDashboard() {
	const navigate = useNavigate();
	const portalBase = usePortalBasePath();
	const staff = useStaffInfo();
	const [workspace, setWorkspace] = useState<ProjectTeamWorkspace | null>(null);
	const [isLoading, setIsLoading] = useState(true);

	const loadWorkspace = useCallback(async () => {
		try {
			setIsLoading(true);
			const response = await projectTeamService.getWorkspace();
			if (response.success && response.data) {
				setWorkspace(response.data);
			}
		} catch (error) {
			console.error("Error loading viewer workspace:", error);
			toast.error("Failed to load your assigned projects");
		} finally {
			setIsLoading(false);
		}
	}, []);

	useDashboardRefresh(loadWorkspace);

	const stats = workspace?.stats;
	const projects = workspace?.projects || [];
	const goTo = (path: string) => navigate(portalPath(portalBase, path));

	return (
		<div className="space-y-6">
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Viewer Portal</h1>
					<Text className="mt-1 text-gray-600">
						Welcome, {staff?.firstName || "Viewer"} {staff?.lastName || ""} — read-only access to assigned project
						information
					</Text>
				</div>
				<Badge variant="secondary" className="w-fit bg-amber-100 text-amber-900">
					<Icon icon="solar:eye-bold-duotone" size={16} className="mr-1" />
					View Only
				</Badge>
			</div>

			<Card className="border-amber-200 bg-amber-50/80">
				<CardContent className="flex flex-wrap items-start gap-4 p-4 text-sm text-amber-950">
					<Icon icon="solar:info-circle-bold-duotone" className="mt-0.5 h-5 w-5 shrink-0" />
					<div>
						<p className="font-semibold">Your access level</p>
						<ul className="mt-2 list-disc space-y-1 pl-5 text-amber-900">
							{getRoleCapabilities("viewer").map((item) => (
								<li key={item}>{item}</li>
							))}
						</ul>
					</div>
				</CardContent>
			</Card>

			{isLoading && !workspace ? (
				<div className="py-16 text-center text-muted-foreground">
					<Icon icon="solar:loading-circle-bold-duotone" size={32} className="mx-auto mb-2 animate-spin" />
					Loading...
				</div>
			) : (
				<>
					<div className="grid grid-cols-1 gap-4 md:grid-cols-3">
						<Card>
							<CardHeader className="pb-2">
								<CardTitle className="text-sm font-medium">Assigned Projects</CardTitle>
							</CardHeader>
							<CardContent>
								<div className="text-2xl font-bold text-blue-600">{stats?.totalProjects || projects.length}</div>
								<Text variant="body2" className="text-muted-foreground">
									{stats?.activeProjects || 0} active
								</Text>
							</CardContent>
						</Card>
						<Card>
							<CardHeader className="pb-2">
								<CardTitle className="text-sm font-medium">Open Tasks</CardTitle>
							</CardHeader>
							<CardContent>
								<div className="text-2xl font-bold text-orange-600">{stats?.openTasks || 0}</div>
								<Text variant="body2" className="text-muted-foreground">
									Across your projects
								</Text>
							</CardContent>
						</Card>
						<Card>
							<CardHeader className="pb-2">
								<CardTitle className="text-sm font-medium">Deliverables</CardTitle>
							</CardHeader>
							<CardContent>
								<div className="text-2xl font-bold text-emerald-600">{stats?.myDeliverables || 0}</div>
								<Text variant="body2" className="text-muted-foreground">
									Available to review
								</Text>
							</CardContent>
						</Card>
					</div>

					<Card>
						<CardHeader>
							<CardTitle>Quick Access</CardTitle>
						</CardHeader>
						<CardContent>
							<div className="grid grid-cols-2 gap-3 md:grid-cols-4">
								<Button variant="outline" className="h-auto flex-col py-4" onClick={() => goTo("/projects")}>
									<Icon icon="solar:folder-open-bold-duotone" size={24} className="mb-2" />
									My Projects
								</Button>
								<Button variant="outline" className="h-auto flex-col py-4" onClick={() => goTo("/contracts")}>
									<Icon icon="solar:document-bold-duotone" size={24} className="mb-2" />
									Contracts
								</Button>
								<Button variant="outline" className="h-auto flex-col py-4" onClick={() => goTo("/deliverables")}>
									<Icon icon="solar:file-check-bold-duotone" size={24} className="mb-2" />
									Deliverables
								</Button>
								<Button variant="outline" className="h-auto flex-col py-4" onClick={() => goTo("/exports")}>
									<Icon icon="solar:download-bold-duotone" size={24} className="mb-2" />
									Export Reports
								</Button>
							</div>
						</CardContent>
					</Card>

					{projects.length > 0 && (
						<Card>
							<CardHeader className="flex flex-row items-center justify-between">
								<CardTitle>Recent Projects</CardTitle>
								<Button variant="ghost" size="sm" onClick={() => goTo("/projects")}>
									View all
								</Button>
							</CardHeader>
							<CardContent className="space-y-2">
								{projects.slice(0, 5).map((project) => (
									<button
										key={project.dbId || project.id}
										type="button"
										className="flex w-full items-center justify-between rounded-lg border p-3 text-left transition-colors hover:bg-muted/50"
										onClick={() => goTo(`/implementation/${project.dbId || project.id}`)}
									>
										<div>
											<p className="font-medium">{project.name}</p>
											<p className="text-xs text-muted-foreground">{project.client}</p>
										</div>
										<Icon icon="solar:arrow-right-linear" size={18} className="text-muted-foreground" />
									</button>
								))}
							</CardContent>
						</Card>
					)}
				</>
			)}
		</div>
	);
}
