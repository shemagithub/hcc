import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Icon } from "@/components/icon";
import { Text } from "@/ui/typography";
import { useNavigate } from "react-router";
import { useState, useEffect } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { Progress } from "@/ui/progress";
import { Input } from "@/ui/input";
import { toast } from "sonner";
import financeProjectService, { type ProjectFinancial } from "@/api/services/financeProjectService";
import { TableActions } from "@/components/table-actions";
import projectService from "@/api/services/projectService";
import { useConfirm } from "@/components/confirm-dialog";

export default function ProjectsPage() {
	const navigate = useNavigate();
	const { confirm } = useConfirm();
	const [searchTerm, setSearchTerm] = useState("");
	const [projects, setProjects] = useState<ProjectFinancial[]>([]);
	const [loading, setLoading] = useState(true);
	const [isDeleting, setIsDeleting] = useState(false);

	useEffect(() => {
		loadProjects();
	}, []);

	const loadProjects = async () => {
		try {
			setLoading(true);
			const data = await financeProjectService.getProjects();
			setProjects(data);
		} catch (error: any) {
			console.error("Error loading projects:", error);
			toast.error(error.message || "Failed to load projects");
		} finally {
			setLoading(false);
		}
	};

	const filteredProjects = projects.filter(
		(p) =>
			p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
			p.client.toLowerCase().includes(searchTerm.toLowerCase()) ||
			p.department.toLowerCase().includes(searchTerm.toLowerCase()),
	);

	const handleViewProject = (project: ProjectFinancial) => {
		// Find project by name or navigate to project details
		navigate(`/projects/${project.id || project.projectId || ""}`);
	};

	const handleUpdateProject = (project: ProjectFinancial) => {
		navigate(`/projects/${project.id || project.projectId || ""}?tab=edit`);
	};

	const handleDeleteProject = async (project: ProjectFinancial) => {
		if (!(await confirm(`Are you sure you want to delete "${project.name}"? This action cannot be undone.`))) {
			return;
		}

		try {
			setIsDeleting(true);
			// Use projectService to delete
			const projectId = project.id || project.projectId;
			if (projectId) {
				await projectService.deleteProject(projectId);
				toast.success("Project deleted successfully");
				loadProjects(); // Reload the list
			}
		} catch (error: any) {
			console.error("Error deleting project:", error);
			toast.error(error.message || "Failed to delete project");
		} finally {
			setIsDeleting(false);
		}
	};

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Assigned Projects</h1>
					<Text className="text-gray-600 mt-1">Financial overview of projects assigned to your department</Text>
				</div>
				<Button onClick={() => navigate("/finance-project/dashboard")}>
					<Icon icon="solar:arrow-left-bold-duotone" size={16} className="mr-2" />
					Back to Dashboard
				</Button>
			</div>

			<Card>
				<CardContent className="pt-6">
					<Input
						placeholder="Search projects..."
						value={searchTerm}
						onChange={(e) => setSearchTerm(e.target.value)}
						className="w-full"
					/>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Projects Financial Status</CardTitle>
				</CardHeader>
				<CardContent>
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Project Name</TableHead>
								<TableHead>Client</TableHead>
								<TableHead>Department</TableHead>
								<TableHead>Budget</TableHead>
								<TableHead>Actual</TableHead>
								<TableHead>Remaining</TableHead>
								<TableHead>Progress</TableHead>
								<TableHead>Health</TableHead>
								<TableHead className="w-0 text-right">Actions</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{loading ? (
								<TableRow>
									<TableCell colSpan={9} className="text-center py-8">
										Loading projects...
									</TableCell>
								</TableRow>
							) : filteredProjects.length === 0 ? (
								<TableRow>
									<TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
										No projects found
									</TableCell>
								</TableRow>
							) : (
								filteredProjects.map((project) => {
									const spentPercent = (project.actual / project.budget) * 100;
									return (
										<TableRow key={project.id}>
											<TableCell className="font-medium">{project.name}</TableCell>
											<TableCell>{project.client}</TableCell>
											<TableCell>{project.department}</TableCell>
											<TableCell>${(project.budget / 1000).toFixed(0)}K</TableCell>
											<TableCell>${(project.actual / 1000).toFixed(0)}K</TableCell>
											<TableCell>${(project.remaining / 1000).toFixed(0)}K</TableCell>
											<TableCell>
												<div className="flex items-center gap-2">
													<Progress value={project.progress} className="w-20 h-2" />
													<span>{project.progress}%</span>
												</div>
											</TableCell>
											<TableCell>
												<Badge
													variant={
														project.health === "On Track"
															? "default"
															: project.health === "Warning"
																? "secondary"
																: "destructive"
													}
												>
													{project.health}
												</Badge>
											</TableCell>
											<TableCell className="text-right">
												<TableActions
													onView={() => handleViewProject(project)}
													onUpdate={() => handleUpdateProject(project)}
													onDelete={() => handleDeleteProject(project)}
													isDeleting={isDeleting}
												/>
											</TableCell>
										</TableRow>
									);
								})
							)}
						</TableBody>
					</Table>
				</CardContent>
			</Card>
		</div>
	);
}
