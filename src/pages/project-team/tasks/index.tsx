import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Input } from "@/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { Text } from "@/ui/typography";
import { toast } from "sonner";
import projectTeamService from "@/api/services/projectTeamService";

export default function ProjectTeamTasksPage() {
	const navigate = useNavigate();
	const [tasks, setTasks] = useState<any[]>([]);
	const [projects, setProjects] = useState<any[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [searchTerm, setSearchTerm] = useState("");
	const [statusFilter, setStatusFilter] = useState("all");

	useEffect(() => {
		loadTasks();
	}, []);

	const loadTasks = async () => {
		try {
			setIsLoading(true);
			const response = await projectTeamService.getWorkspace();
			if (response.success && response.data) {
				setTasks(response.data.tasks || []);
				setProjects(response.data.projects || []);
			}
		} catch (error) {
			console.error("Error loading project team tasks:", error);
			toast.error("Failed to load your tasks");
		} finally {
			setIsLoading(false);
		}
	};

	const getProjectName = (projectId?: number) => {
		const project = projects.find((item) => item.dbId === projectId || item.id === projectId);
		return project?.name || "Unknown project";
	};

	const filteredTasks = tasks.filter((task) => {
		const matchesSearch =
			!searchTerm ||
			task.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
			getProjectName(task.projectId).toLowerCase().includes(searchTerm.toLowerCase());
		const matchesStatus = statusFilter === "all" || task.status === statusFilter;
		return matchesSearch && matchesStatus;
	});

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-3xl font-bold text-gray-900">My Tasks</h1>
				<Text className="text-gray-600 mt-1">Tasks assigned to you across your implementation projects</Text>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>Assigned Tasks</CardTitle>
					<CardDescription>Track and complete work assigned to you on active projects</CardDescription>
				</CardHeader>
				<CardContent>
					<div className="flex gap-4 mb-4">
						<Input
							placeholder="Search tasks or projects..."
							value={searchTerm}
							onChange={(event) => setSearchTerm(event.target.value)}
							className="flex-1"
						/>
						<Select value={statusFilter} onValueChange={setStatusFilter}>
							<SelectTrigger className="w-[180px]">
								<SelectValue placeholder="Filter by status" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">All Statuses</SelectItem>
								<SelectItem value="pending">Pending</SelectItem>
								<SelectItem value="in_progress">In Progress</SelectItem>
								<SelectItem value="completed">Completed</SelectItem>
								<SelectItem value="overdue">Overdue</SelectItem>
							</SelectContent>
						</Select>
					</div>

					{isLoading ? (
						<div className="flex items-center justify-center py-12">
							<Icon icon="solar:loading-circle-bold-duotone" size={32} className="animate-spin text-primary" />
							<Text className="ml-3">Loading tasks...</Text>
						</div>
					) : filteredTasks.length === 0 ? (
						<div className="text-center py-12 text-muted-foreground">
							<Icon icon="solar:checklist-bold-duotone" size={48} className="mx-auto mb-4 text-gray-400" />
							<Text>No tasks assigned to you yet.</Text>
						</div>
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Task</TableHead>
									<TableHead>Project</TableHead>
									<TableHead>Priority</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Due Date</TableHead>
									<TableHead>Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{filteredTasks.map((task) => (
									<TableRow key={task.id || task.dbId}>
										<TableCell className="font-medium">{task.title}</TableCell>
										<TableCell>{getProjectName(task.projectId)}</TableCell>
										<TableCell>
											<Badge variant={task.priority === "critical" ? "destructive" : "outline"}>
												{task.priority || "medium"}
											</Badge>
										</TableCell>
										<TableCell>
											<Badge variant={task.status === "overdue" ? "destructive" : "secondary"}>
												{task.status?.replace(/_/g, " ")}
											</Badge>
										</TableCell>
										<TableCell>{task.dueDate || "—"}</TableCell>
										<TableCell>
											<Button
												variant="outline"
												size="sm"
												onClick={() => navigate(`/project-team/implementation/${task.projectId}?tab=tasks`)}
											>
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
