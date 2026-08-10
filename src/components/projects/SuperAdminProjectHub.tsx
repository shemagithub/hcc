import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Input } from "@/ui/input";
import { Progress } from "@/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { Text } from "@/ui/typography";
import { toast } from "sonner";
import projectService, { type Project } from "@/api/services/projectService";
import { useCurrencyFormat } from "@/hooks/use-currency-format";
import { resolveProjectRouteId } from "@/utils/project-utils";

interface SuperAdminProjectHubProps {
	manageBasePath?: string;
	title?: string;
	description?: string;
}

function getPhaseFromStatus(status?: string) {
	if (!status) return "Unknown";
	const phaseMap: Record<string, string> = {
		planning: "Planning",
		ongoing: "Implementation",
		near_completion: "Client Review",
		completed: "Closure",
		overdue: "Implementation",
		on_hold: "On Hold",
		cancelled: "Cancelled",
	};
	return phaseMap[status] || status;
}

function getStatusBadgeVariant(status?: string) {
	if (!status) return "secondary" as const;
	const statusMap: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
		planning: "secondary",
		ongoing: "default",
		near_completion: "default",
		completed: "default",
		overdue: "destructive",
		on_hold: "outline",
		cancelled: "secondary",
	};
	return statusMap[status] || "secondary";
}

export default function SuperAdminProjectHub({
	manageBasePath = "/projects/implementation",
	title = "All Projects",
	description = "Open any project to manage phases, tasks, team, risks, finances, and deliverables.",
}: SuperAdminProjectHubProps) {
	const navigate = useNavigate();
	const { formatCurrency } = useCurrencyFormat();
	const [projects, setProjects] = useState<Project[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [searchTerm, setSearchTerm] = useState("");
	const [selectedStatus, setSelectedStatus] = useState("all");

	useEffect(() => {
		loadProjects();
	}, []);

	const loadProjects = async () => {
		try {
			setIsLoading(true);
			const response = await projectService.getProjects({ limit: 1000 });
			if (response.success && response.data) {
				setProjects(Array.isArray(response.data) ? response.data : []);
			} else {
				setProjects([]);
			}
		} catch (error: any) {
			console.error("Error loading projects:", error);
			toast.error(error.message || "Failed to load projects");
			setProjects([]);
		} finally {
			setIsLoading(false);
		}
	};

	const filteredProjects = projects.filter((project) => {
		const matchesSearch =
			!searchTerm ||
			project.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
			project.client?.toLowerCase().includes(searchTerm.toLowerCase()) ||
			project.manager?.toLowerCase().includes(searchTerm.toLowerCase());
		const matchesStatus = selectedStatus === "all" || project.status === selectedStatus;
		return matchesSearch && matchesStatus;
	});

	const stats = {
		total: projects.length,
		planning: projects.filter((p) => p.status === "planning").length,
		implementation: projects.filter((p) => p.status === "ongoing").length,
		review: projects.filter((p) => p.status === "near_completion").length,
		completed: projects.filter((p) => p.status === "completed").length,
		atRisk: projects.filter((p) => p.status === "overdue" || p.priority === "critical" || p.priority === "high").length,
	};

	const handleManageProject = (project: Project) => {
		const routeId = resolveProjectRouteId(project);
		if (routeId) {
			navigate(`${manageBasePath}/${routeId}`);
		}
	};

	return (
		<div className="space-y-6">
			<div>
				<h2 className="text-2xl font-bold tracking-tight">{title}</h2>
				<Text className="text-muted-foreground mt-1">{description}</Text>
			</div>

			<div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm font-medium">Total</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{stats.total}</div>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm font-medium">Planning</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-purple-600">{stats.planning}</div>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm font-medium">Implementation</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-green-600">{stats.implementation}</div>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm font-medium">Client Review</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-yellow-600">{stats.review}</div>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm font-medium">Completed</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-blue-600">{stats.completed}</div>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm font-medium">At Risk</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-red-600">{stats.atRisk}</div>
					</CardContent>
				</Card>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>Project Management Hub</CardTitle>
					<CardDescription>
						Each project opens its own workspace — phases, tasks, team, risks, expenses, and reports.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<div className="flex flex-col sm:flex-row gap-4 mb-4">
						<Input
							placeholder="Search by project, client, or manager..."
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
							className="flex-1"
						/>
						<Select value={selectedStatus} onValueChange={setSelectedStatus}>
							<SelectTrigger className="w-full sm:w-[200px]">
								<SelectValue placeholder="Filter by status" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">All Statuses</SelectItem>
								<SelectItem value="planning">Planning</SelectItem>
								<SelectItem value="ongoing">Implementation</SelectItem>
								<SelectItem value="near_completion">Client Review</SelectItem>
								<SelectItem value="completed">Completed</SelectItem>
								<SelectItem value="overdue">Overdue</SelectItem>
								<SelectItem value="on_hold">On Hold</SelectItem>
							</SelectContent>
						</Select>
					</div>

					{isLoading ? (
						<div className="flex items-center justify-center py-12">
							<Icon icon="solar:loading-circle-bold-duotone" size={32} className="animate-spin text-primary" />
							<Text className="ml-3">Loading projects...</Text>
						</div>
					) : filteredProjects.length === 0 ? (
						<div className="text-center py-12 text-muted-foreground">
							<Icon icon="solar:folder-open-bold-duotone" size={48} className="mx-auto mb-4 text-gray-400" />
							<Text>No projects found.</Text>
						</div>
					) : (
						<div className="overflow-x-auto">
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Project</TableHead>
										<TableHead>Client</TableHead>
										<TableHead>Manager</TableHead>
										<TableHead>Phase</TableHead>
										<TableHead>Progress</TableHead>
										<TableHead>Status</TableHead>
										<TableHead>Budget</TableHead>
										<TableHead className="text-right">Actions</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{filteredProjects.map((project) => (
										<TableRow key={project.dbId || project.id}>
											<TableCell>
												<div className="font-medium">{project.name}</div>
												<div className="text-xs text-muted-foreground">{project.projectId || project.id}</div>
											</TableCell>
											<TableCell>{project.client}</TableCell>
											<TableCell>{project.manager || "—"}</TableCell>
											<TableCell>
												<Badge variant="outline">{getPhaseFromStatus(project.status)}</Badge>
											</TableCell>
											<TableCell>
												<div className="flex items-center gap-2 min-w-[120px]">
													<Progress value={project.progress || 0} className="h-2 flex-1" />
													<span className="text-sm">{project.progress || 0}%</span>
												</div>
											</TableCell>
											<TableCell>
												<Badge variant={getStatusBadgeVariant(project.status)}>
													{project.status?.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) || "N/A"}
												</Badge>
											</TableCell>
											<TableCell>
												<div className="text-sm">
													<div>{formatCurrency(project.spent || 0)}</div>
													<div className="text-muted-foreground">of {formatCurrency(project.budget || 0)}</div>
												</div>
											</TableCell>
											<TableCell className="text-right">
												<Button size="sm" onClick={() => handleManageProject(project)}>
													<Icon icon="solar:settings-bold-duotone" size={16} className="mr-2" />
													Manage Project
												</Button>
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</div>
					)}
				</CardContent>
			</Card>
		</div>
	);
}
