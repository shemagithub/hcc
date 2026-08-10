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
import projectTeamService, { type ProjectTeamWorkspaceProject } from "@/api/services/projectTeamService";
import { formatProjectRole, getRoleCapabilities } from "@/constants/project-team";
import { useCurrencyFormat } from "@/hooks/use-currency-format";

export default function ProjectTeamProjectsPage() {
	const navigate = useNavigate();
	const { formatCurrency } = useCurrencyFormat();
	const [projects, setProjects] = useState<ProjectTeamWorkspaceProject[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [searchTerm, setSearchTerm] = useState("");
	const [roleFilter, setRoleFilter] = useState("all");

	useEffect(() => {
		loadProjects();
	}, []);

	const loadProjects = async () => {
		try {
			setIsLoading(true);
			const response = await projectTeamService.getWorkspace();
			if (response.success && response.data) {
				setProjects(response.data.projects || []);
			}
		} catch (error) {
			console.error("Error loading project team projects:", error);
			toast.error("Failed to load your projects");
		} finally {
			setIsLoading(false);
		}
	};

	const filteredProjects = projects.filter((project) => {
		const matchesSearch =
			!searchTerm ||
			project.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
			project.client?.toLowerCase().includes(searchTerm.toLowerCase());
		const matchesRole = roleFilter === "all" || project.projectRole === roleFilter;
		return matchesSearch && matchesRole;
	});

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-3xl font-bold text-gray-900">My Implementation Projects</h1>
				<Text className="text-gray-600 mt-1">
					Projects where you are assigned as project manager, team lead, contributor, or viewer
				</Text>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>Assigned Projects</CardTitle>
					<CardDescription>
						Open a project to work on tasks, deliverables, and reports based on your role
					</CardDescription>
				</CardHeader>
				<CardContent>
					<div className="flex gap-4 mb-4">
						<Input
							placeholder="Search projects..."
							value={searchTerm}
							onChange={(event) => setSearchTerm(event.target.value)}
							className="flex-1"
						/>
						<Select value={roleFilter} onValueChange={setRoleFilter}>
							<SelectTrigger className="w-[200px]">
								<SelectValue placeholder="Filter by role" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">All Roles</SelectItem>
								<SelectItem value="project_manager">Project Manager</SelectItem>
								<SelectItem value="team_lead">Team Lead</SelectItem>
								<SelectItem value="contributor">Contributor</SelectItem>
								<SelectItem value="viewer">Viewer</SelectItem>
							</SelectContent>
						</Select>
					</div>

					{isLoading ? (
						<div className="flex items-center justify-center py-12">
							<Icon icon="solar:loading-circle-bold-duotone" size={32} className="animate-spin text-primary" />
							<Text className="ml-3">Loading your projects...</Text>
						</div>
					) : filteredProjects.length === 0 ? (
						<div className="text-center py-12 text-muted-foreground">
							<Icon icon="solar:folder-open-bold-duotone" size={48} className="mx-auto mb-4 text-gray-400" />
							<Text>No assigned implementation projects found.</Text>
						</div>
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Project</TableHead>
									<TableHead>Client</TableHead>
									<TableHead>Your Role</TableHead>
									<TableHead>Responsibilities</TableHead>
									<TableHead>Progress</TableHead>
									<TableHead>Budget</TableHead>
									<TableHead>Access</TableHead>
									<TableHead>Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{filteredProjects.map((project) => (
									<TableRow key={project.dbId || project.id}>
										<TableCell className="font-medium">{project.name}</TableCell>
										<TableCell>{project.client}</TableCell>
										<TableCell>
											<Badge variant={project.canManage ? "default" : "outline"}>
												{formatProjectRole(project.projectRole)}
											</Badge>
										</TableCell>
										<TableCell className="max-w-[220px] text-sm text-muted-foreground">
											{getRoleCapabilities(project.projectRole)[0]}
										</TableCell>
										<TableCell>
											<div className="flex items-center gap-2">
												<Progress value={project.progress || 0} className="w-20 h-2" />
												<span>{project.progress || 0}%</span>
											</div>
										</TableCell>
										<TableCell>
											{formatCurrency(project.spent || 0)} / {formatCurrency(project.budget || 0)}
										</TableCell>
										<TableCell>
											{project.isViewer ? (
												<Badge variant="secondary">Read only</Badge>
											) : project.canManage ? (
												<Badge>Manage</Badge>
											) : (
												<Badge variant="outline">Contribute</Badge>
											)}
										</TableCell>
										<TableCell>
											<Button
												variant="outline"
												size="sm"
												onClick={() => navigate(`/project-team/implementation/${project.dbId || project.id}`)}
											>
												<Icon icon="solar:eye-bold-duotone" size={16} className="mr-2" />
												Open Project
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
