import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Input } from "@/ui/input";
import { Progress } from "@/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { toast } from "sonner";
import projectService, { type Project } from "@/api/services/projectService";
import { useCurrencyFormat } from "@/hooks/use-currency-format";
import { Text } from "@/ui/typography";
import { resolveProjectDbId, resolveProjectRouteId } from "@/utils/project-utils";

export default function ImplementationProjectsPage() {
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
				const projectsData = Array.isArray(response.data) ? response.data : [];
				setProjects(projectsData);
			} else {
				setProjects([]);
			}
		} catch (error: any) {
			console.error("Error loading projects:", error);
			toast.error("Failed to load implementation projects");
			setProjects([]);
		} finally {
			setIsLoading(false);
		}
	};

	const getStatusBadgeVariant = (status?: string) => {
		if (!status) return "secondary";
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
	};

	const getPhaseFromStatus = (status?: string): string => {
		if (!status) return "Unknown";
		const phaseMap: Record<string, string> = {
			planning: "Planning",
			ongoing: "Implementation",
			near_completion: "Client Review",
			completed: "Project Closure",
			overdue: "Implementation",
			on_hold: "On Hold",
			cancelled: "Cancelled",
		};
		return phaseMap[status] || status;
	};

	const filteredProjects = projects.filter((project) => {
		const matchesSearch =
			!searchTerm ||
			project.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
			project.client?.toLowerCase().includes(searchTerm.toLowerCase());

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

	const handleViewProject = (project: Project) => {
		const routeId = resolveProjectRouteId(project);
		if (routeId) {
			navigate(`/project-manager/implementation/${routeId}`);
		}
	};

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Implementation Projects</h1>
					<Text className="text-gray-600 mt-1">Manage project implementation from initiation to closure</Text>
				</div>
			</div>

			{/* Stats Cards */}
			<div className="grid grid-cols-1 md:grid-cols-6 gap-4">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Projects</CardTitle>
						<Icon icon="solar:folder-open-bold-duotone" size={20} className="text-blue-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{stats.total}</div>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Planning</CardTitle>
						<Icon icon="solar:document-text-bold-duotone" size={20} className="text-purple-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-purple-600">{stats.planning}</div>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Implementation</CardTitle>
						<Icon icon="solar:rocket-2-bold-duotone" size={20} className="text-green-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-green-600">{stats.implementation}</div>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Client Review</CardTitle>
						<Icon icon="solar:eye-bold-duotone" size={20} className="text-yellow-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-yellow-600">{stats.review}</div>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Completed</CardTitle>
						<Icon icon="solar:check-circle-bold-duotone" size={20} className="text-blue-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-blue-600">{stats.completed}</div>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">At Risk</CardTitle>
						<Icon icon="solar:danger-triangle-bold-duotone" size={20} className="text-red-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-red-600">{stats.atRisk}</div>
					</CardContent>
				</Card>
			</div>

			{/* Filters */}
			<Card>
				<CardHeader>
					<CardTitle>Implementation Projects</CardTitle>
					<CardDescription>View and manage all implementation projects</CardDescription>
				</CardHeader>
				<CardContent>
					<div className="flex gap-4 mb-4">
						<Input
							placeholder="Search projects..."
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
							className="flex-1"
						/>
						<Select value={selectedStatus} onValueChange={setSelectedStatus}>
							<SelectTrigger className="w-[180px]">
								<SelectValue placeholder="Filter by status" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">All Statuses</SelectItem>
								<SelectItem value="planning">Planning</SelectItem>
								<SelectItem value="ongoing">Implementation</SelectItem>
								<SelectItem value="near_completion">Client Review</SelectItem>
								<SelectItem value="completed">Completed</SelectItem>
								<SelectItem value="overdue">Overdue</SelectItem>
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
							<Text>No implementation projects found.</Text>
						</div>
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Project</TableHead>
									<TableHead>Client</TableHead>
									<TableHead>Phase</TableHead>
									<TableHead>Progress</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Budget</TableHead>
									<TableHead>Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{filteredProjects.map((project) => (
									<TableRow key={project.id || project.dbId}>
										<TableCell className="font-medium">{project.name}</TableCell>
										<TableCell>{project.client}</TableCell>
										<TableCell>
											<Badge variant="outline">{getPhaseFromStatus(project.status)}</Badge>
										</TableCell>
										<TableCell>
											<div className="flex items-center gap-2">
												<Progress value={project.progress || 0} className="w-20 h-2" />
												<span>{project.progress || 0}%</span>
											</div>
										</TableCell>
										<TableCell>
											<Badge variant={getStatusBadgeVariant(project.status)}>
												{project.status?.replace("_", " ").replace(/\b\w/g, (l) => l.toUpperCase()) || "N/A"}
											</Badge>
										</TableCell>
										<TableCell>
											{formatCurrency(project.spent || 0)} / {formatCurrency(project.budget || 0)}
										</TableCell>
										<TableCell>
											<Button variant="outline" size="sm" onClick={() => handleViewProject(project)}>
												<Icon icon="solar:settings-bold-duotone" size={16} className="mr-2" />
												Manage Project
											</Button>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</CardContent>
			</Card>
		</div>
	);
}
