import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Icon } from "@/components/icon";
import { Text, Title } from "@/ui/typography";
import { useNavigate, useLocation } from "react-router";
import { useState, useEffect, useMemo } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/ui/tabs";
import { Progress } from "@/ui/progress";
import { Avatar, AvatarFallback } from "@/ui/avatar";
import { Input } from "@/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { toast } from "sonner";
import teamService, {
	type TeamMember,
	type ResourceAllocation,
	type WorkloadData,
	type SkillMatch,
} from "@/api/services/teamService";
import projectService, { type Project } from "@/api/services/projectService";
import CreateProjectTeamMemberDialog from "@/components/project-team/CreateProjectTeamMemberDialog";
import { useStaffInfo } from "@/store/staffStore";

export default function TeamPage() {
	const navigate = useNavigate();
	const location = useLocation();
	const [searchTerm, setSearchTerm] = useState("");
	const [activeTab, setActiveTab] = useState(() => {
		if (location.pathname.includes("/allocation")) return "allocation";
		if (location.pathname.includes("/workload")) return "workload";
		if (location.pathname.includes("/skills")) return "skills";
		return "overview";
	});
	const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
	const [resourceAllocations, setResourceAllocations] = useState<ResourceAllocation[]>([]);
	const [workloadData, setWorkloadData] = useState<WorkloadData[]>([]);
	const [skillsMatching, setSkillsMatching] = useState<SkillMatch[]>([]);
	const [projects, setProjects] = useState<Project[]>([]);
	const [selectedProject, setSelectedProject] = useState<string>("all");
	const [isLoading, setIsLoading] = useState(true);
	const [stats, setStats] = useState({
		teamOverview: {
			total: 0,
			available: 0,
			busy: 0,
			unavailable: 0,
			averageWorkload: 0,
			totalSkills: 0,
			assignedToProjects: 0,
		},
		resourceAllocation: {
			totalProjects: 0,
			totalResources: 0,
			averageUtilization: 0,
			totalEngineers: 0,
			totalSpecialists: 0,
			totalManagers: 0,
		},
		workloadOverview: { total: 0, overloaded: 0, high: 0, normal: 0, light: 0, averageWorkload: 0 },
		skillsMatching: { total: 0, withGaps: 0, adequate: 0, totalNeeded: 0, totalAvailable: 0, totalGap: 0 },
	});
	const staff = useStaffInfo();
	const [createTeamLeadOpen, setCreateTeamLeadOpen] = useState(false);

	useEffect(() => {
		loadProjects();
	}, []);

	useEffect(() => {
		loadData();
	}, [activeTab, selectedProject]);

	const loadProjects = async () => {
		try {
			const response = await projectService.getProjects({ limit: 1000 });
			if (response.success) {
				setProjects(response.data || []);
			}
		} catch (error: any) {
			console.error("Failed to load projects:", error);
		}
	};

	const loadData = async () => {
		try {
			setIsLoading(true);
			const projectId = selectedProject !== "all" ? parseInt(selectedProject) : undefined;

			if (activeTab === "overview") {
				const response = await teamService.getTeamOverview({
					projectId,
					search: searchTerm || undefined,
				});
				if (response.success) {
					setTeamMembers(response.data || []);
					setStats((prev) => ({ ...prev, teamOverview: response.stats }));
				}
			} else if (activeTab === "allocation") {
				const response = await teamService.getResourceAllocation({ projectId });
				if (response.success) {
					setResourceAllocations(response.data || []);
					setStats((prev) => ({ ...prev, resourceAllocation: response.stats }));
				}
			} else if (activeTab === "workload") {
				const response = await teamService.getWorkloadOverview({ projectId });
				if (response.success) {
					setWorkloadData(response.data || []);
					setStats((prev) => ({ ...prev, workloadOverview: response.stats }));
				}
			} else if (activeTab === "skills") {
				const response = await teamService.getSkillsMatching({ projectId });
				if (response.success) {
					setSkillsMatching(response.data || []);
					setStats((prev) => ({ ...prev, skillsMatching: response.stats }));
				}
			}
		} catch (error: any) {
			console.error("Error loading team data:", error);
			toast.error(error.message || "Failed to load team data");
		} finally {
			setIsLoading(false);
		}
	};

	const filteredTeamMembers = useMemo(() => {
		if (!searchTerm) return teamMembers;
		const searchLower = searchTerm.toLowerCase();
		return teamMembers.filter(
			(member) =>
				member.name.toLowerCase().includes(searchLower) ||
				member.role?.toLowerCase().includes(searchLower) ||
				member.email?.toLowerCase().includes(searchLower) ||
				member.project?.toLowerCase().includes(searchLower) ||
				member.skills?.some((skill) => skill.toLowerCase().includes(searchLower)),
		);
	}, [teamMembers, searchTerm]);

	const getAvailabilityColor = (availability: string) => {
		switch (availability) {
			case "Available":
				return "bg-green-100 text-green-800";
			case "Busy":
				return "bg-red-100 text-red-800";
			case "Moderate":
				return "bg-yellow-100 text-yellow-800";
			case "Limited":
				return "bg-orange-100 text-orange-800";
			case "Unavailable":
				return "bg-gray-100 text-gray-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const getWorkloadStatusColor = (status: string) => {
		switch (status) {
			case "Overloaded":
				return "bg-red-100 text-red-800";
			case "High":
				return "bg-orange-100 text-orange-800";
			case "Normal":
				return "bg-green-100 text-green-800";
			case "Light":
				return "bg-blue-100 text-blue-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<div>
					<Title as="h1" className="text-3xl font-bold">
						Team & Resources
					</Title>
					<Text className="text-muted-foreground mt-1">
						Manage engineers, experts allocation, workload, and skill matching
					</Text>
				</div>
				<div className="flex gap-2">
					<Button onClick={() => setCreateTeamLeadOpen(true)}>
						<Icon icon="solar:user-plus-rounded-bold-duotone" size={16} className="mr-2" />
						Create Team Lead
					</Button>
					<Button variant="outline" onClick={() => navigate("/project-manager/dashboard")}>
						<Icon icon="solar:arrow-left-bold-duotone" size={16} className="mr-2" />
						Back to Dashboard
					</Button>
				</div>
			</div>

			{/* Summary Cards */}
			<div className="grid grid-cols-1 md:grid-cols-4 gap-4">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Team Members</CardTitle>
						<Icon icon="solar:users-group-rounded-bold-duotone" size={20} className="text-blue-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-blue-600">{stats.teamOverview.total}</div>
						<Text variant="body2" className="text-muted-foreground">
							Total staff
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Available</CardTitle>
						<Icon icon="solar:check-circle-bold-duotone" size={20} className="text-green-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-green-600">{stats.teamOverview.available}</div>
						<Text variant="body2" className="text-muted-foreground">
							Ready for assignment
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Average Workload</CardTitle>
						<Icon icon="solar:chart-2-bold-duotone" size={20} className="text-orange-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-orange-600">{stats.teamOverview.averageWorkload}%</div>
						<Text variant="body2" className="text-muted-foreground">
							Across all members
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Skill Gaps</CardTitle>
						<Icon icon="solar:danger-triangle-bold-duotone" size={20} className="text-red-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-red-600">{stats.skillsMatching.withGaps}</div>
						<Text variant="body2" className="text-muted-foreground">
							Need attention
						</Text>
					</CardContent>
				</Card>
			</div>

			<Card>
				<CardHeader>
					<div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
						<CardTitle>Team Management</CardTitle>
						<div className="flex flex-col md:flex-row gap-2 w-full md:w-auto">
							<Input
								placeholder="Search team members..."
								value={searchTerm}
								onChange={(e) => setSearchTerm(e.target.value)}
								className="w-full md:w-64"
							/>
							<Select value={selectedProject} onValueChange={setSelectedProject}>
								<SelectTrigger className="w-full md:w-48">
									<SelectValue placeholder="All Projects" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="all">All Projects</SelectItem>
									{projects.map((project) => (
										<SelectItem key={project.id} value={project.dbId?.toString() || project.id}>
											{project.name} ({project.projectCode})
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					</div>
				</CardHeader>
				<CardContent>
					<Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
						<TabsList className="grid w-full grid-cols-4">
							<TabsTrigger value="overview">Team Overview ({stats.teamOverview.total})</TabsTrigger>
							<TabsTrigger value="allocation">
								Resource Allocation ({stats.resourceAllocation.totalProjects})
							</TabsTrigger>
							<TabsTrigger value="workload">Workload Overview ({stats.workloadOverview.total})</TabsTrigger>
							<TabsTrigger value="skills">Skill Matching ({stats.skillsMatching.withGaps})</TabsTrigger>
						</TabsList>

						<TabsContent value="overview" className="mt-4">
							{isLoading ? (
								<div className="flex items-center justify-center py-8">
									<Icon icon="solar:loading-bold-duotone" className="h-8 w-8 animate-spin" />
								</div>
							) : filteredTeamMembers.length === 0 ? (
								<div className="text-center py-8">
									<Text className="text-muted-foreground">No team members found</Text>
								</div>
							) : (
								<div className="space-y-4">
									{filteredTeamMembers.map((member) => (
										<div
											key={member.id || member.dbId}
											className="flex items-center justify-between p-4 rounded-lg border"
										>
											<div className="flex items-center gap-4 flex-1">
												<Avatar className="h-12 w-12">
													<AvatarFallback>
														{member.name
															.split(" ")
															.map((n) => n[0])
															.join("")
															.toUpperCase()}
													</AvatarFallback>
												</Avatar>
												<div className="flex-1">
													<Text className="font-semibold text-lg">{member.name}</Text>
													<Text variant="body2" className="text-muted-foreground">
														{member.role} • {member.project}
													</Text>
													{member.departmentName && (
														<Text variant="body2" className="text-muted-foreground text-xs">
															{member.departmentName}
														</Text>
													)}
													<div className="flex items-center gap-2 mt-2">
														{member.skills &&
															member.skills.slice(0, 5).map((skill, idx) => (
																<Badge key={idx} variant="secondary" className="text-xs">
																	{skill}
																</Badge>
															))}
														{member.skills && member.skills.length > 5 && (
															<Badge variant="outline" className="text-xs">
																+{member.skills.length - 5} more
															</Badge>
														)}
													</div>
												</div>
											</div>
											<div className="flex items-center gap-4">
												<div className="text-right">
													<Text variant="body2" className="text-muted-foreground">
														Workload
													</Text>
													<div className="flex items-center gap-2">
														<Progress value={member.workload} className="w-24 h-2" />
														<span className="font-medium">{member.workload}%</span>
													</div>
												</div>
												<Badge className={getAvailabilityColor(member.availability)}>{member.availability}</Badge>
											</div>
										</div>
									))}
								</div>
							)}
						</TabsContent>

						<TabsContent value="allocation" className="mt-4">
							{isLoading ? (
								<div className="flex items-center justify-center py-8">
									<Icon icon="solar:loading-bold-duotone" className="h-8 w-8 animate-spin" />
								</div>
							) : resourceAllocations.length === 0 ? (
								<div className="text-center py-8">
									<Text className="text-muted-foreground">No resource allocation data found</Text>
								</div>
							) : (
								<Table>
									<TableHeader>
										<TableRow>
											<TableHead>Project</TableHead>
											<TableHead>Engineers</TableHead>
											<TableHead>Specialists</TableHead>
											<TableHead>Managers</TableHead>
											<TableHead>Others</TableHead>
											<TableHead>Total</TableHead>
											<TableHead>Utilization</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{resourceAllocations.map((allocation) => (
											<TableRow key={allocation.projectId || allocation.projectDbId}>
												<TableCell className="font-medium">
													<div>
														<Text className="font-semibold">{allocation.project}</Text>
														{allocation.projectCode && (
															<Text variant="body2" className="text-muted-foreground text-xs">
																{allocation.projectCode}
															</Text>
														)}
													</div>
												</TableCell>
												<TableCell>{allocation.engineers}</TableCell>
												<TableCell>{allocation.specialists}</TableCell>
												<TableCell>{allocation.managers}</TableCell>
												<TableCell>{allocation.others}</TableCell>
												<TableCell>{allocation.total}</TableCell>
												<TableCell>
													<div className="flex items-center gap-2">
														<Progress value={allocation.utilization} className="w-24 h-2" />
														<span>{allocation.utilization}%</span>
													</div>
												</TableCell>
											</TableRow>
										))}
									</TableBody>
								</Table>
							)}
						</TabsContent>

						<TabsContent value="workload" className="mt-4">
							{isLoading ? (
								<div className="flex items-center justify-center py-8">
									<Icon icon="solar:loading-bold-duotone" className="h-8 w-8 animate-spin" />
								</div>
							) : workloadData.length === 0 ? (
								<div className="text-center py-8">
									<Text className="text-muted-foreground">No workload data found</Text>
								</div>
							) : (
								<Table>
									<TableHeader>
										<TableRow>
											<TableHead>Team Member</TableHead>
											<TableHead>Role</TableHead>
											<TableHead>Projects</TableHead>
											<TableHead>Tasks</TableHead>
											<TableHead>Workload</TableHead>
											<TableHead>Status</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{workloadData.map((member) => (
											<TableRow key={member.id || member.dbId}>
												<TableCell className="font-medium">{member.name}</TableCell>
												<TableCell>{member.role}</TableCell>
												<TableCell>
													{member.projects && member.projects.length > 0 ? (
														<div>
															<Text className="text-sm">{member.projects[0].name}</Text>
															{member.projects.length > 1 && (
																<Text variant="body2" className="text-muted-foreground text-xs">
																	+{member.projects.length - 1} more
																</Text>
															)}
														</div>
													) : (
														<Text className="text-muted-foreground">No projects</Text>
													)}
												</TableCell>
												<TableCell>{member.taskCount || 0}</TableCell>
												<TableCell>
													<div className="flex items-center gap-2">
														<Progress value={member.workload} className="w-32 h-2" />
														<span>{member.workload}%</span>
													</div>
												</TableCell>
												<TableCell>
													<Badge className={getWorkloadStatusColor(member.status)}>{member.status}</Badge>
												</TableCell>
											</TableRow>
										))}
									</TableBody>
								</Table>
							)}
						</TabsContent>

						<TabsContent value="skills" className="mt-4">
							{isLoading ? (
								<div className="flex items-center justify-center py-8">
									<Icon icon="solar:loading-bold-duotone" className="h-8 w-8 animate-spin" />
								</div>
							) : skillsMatching.length === 0 ? (
								<div className="text-center py-8">
									<Text className="text-muted-foreground">No skills matching data found</Text>
								</div>
							) : (
								<Table>
									<TableHeader>
										<TableRow>
											<TableHead>Skill</TableHead>
											<TableHead>Category</TableHead>
											<TableHead>Needed</TableHead>
											<TableHead>Available</TableHead>
											<TableHead>Gap</TableHead>
											<TableHead>Status</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{skillsMatching.map((skill) => (
											<TableRow key={skill.skillId || skill.skillDbId}>
												<TableCell className="font-medium">{skill.skill}</TableCell>
												<TableCell>{skill.category || "N/A"}</TableCell>
												<TableCell>{skill.needed}</TableCell>
												<TableCell>{skill.available}</TableCell>
												<TableCell>
													<Badge variant={skill.gap > 0 ? "destructive" : "outline"}>{skill.gap}</Badge>
												</TableCell>
												<TableCell>
													<Badge variant={skill.gap > 0 ? "destructive" : "default"}>{skill.status}</Badge>
												</TableCell>
											</TableRow>
										))}
									</TableBody>
								</Table>
							)}
						</TabsContent>
					</Tabs>
				</CardContent>
			</Card>

			<CreateProjectTeamMemberDialog
				open={createTeamLeadOpen}
				onOpenChange={setCreateTeamLeadOpen}
				projectId={
					selectedProject !== "all"
						? parseInt(selectedProject, 10)
						: projects[0]?.dbId || (projects[0]?.id ? parseInt(String(projects[0].id), 10) : undefined)
				}
				defaultProjectRole="team_lead"
				defaultDepartmentId={staff?.departmentId || null}
				creatorProjectRole="project_manager"
				isElevatedCreator
				assignableRoles={["team_lead", "contributor", "viewer"]}
				onCreated={() => {
					toast.success("Team lead account created");
					loadData();
				}}
			/>
		</div>
	);
}
