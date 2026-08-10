import { Icon } from "@/components/icon";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Button } from "@/ui/button";
import { Text, Title } from "@/ui/typography";
import { useNavigate } from "react-router";
import { Badge } from "@/ui/badge";

export default function ManageProjects() {
	const navigate = useNavigate();

	const managementCards = [
		{
			title: "Implementation Management",
			description: "Manage every project — phases, tasks, team, risks, and deliverables per project",
			icon: "solar:settings-bold-duotone",
			path: "/projects/implementation",
			color: "text-primary",
			bgColor: "bg-primary/10",
		},
		{
			title: "Project Timelines",
			description: "Visualize project progress with Gantt charts and milestone tracking",
			icon: "solar:calendar-bold-duotone",
			path: "/projects/timelines",
			color: "text-blue-500",
			bgColor: "bg-blue-50 dark:bg-blue-950",
		},
		{
			title: "Task Management",
			description: "Assign, track, and manage project tasks across all teams",
			icon: "solar:checklist-bold-duotone",
			path: "/projects/tasks",
			color: "text-green-500",
			bgColor: "bg-green-50 dark:bg-green-950",
		},
		{
			title: "Documents",
			description: "Manage, share, and collaborate on project files and documents",
			icon: "solar:document-bold-duotone",
			path: "/projects/documents",
			color: "text-purple-500",
			bgColor: "bg-purple-50 dark:bg-purple-950",
		},
		{
			title: "All Projects",
			description: "View and manage all projects in the system",
			icon: "solar:folder-bold-duotone",
			path: "/projects/all",
			color: "text-orange-500",
			bgColor: "bg-orange-50 dark:bg-orange-950",
		},
		{
			title: "Create Project",
			description: "Create a new project from scratch or from approved opportunities",
			icon: "solar:add-circle-bold-duotone",
			path: "/projects/create",
			color: "text-indigo-500",
			bgColor: "bg-indigo-50 dark:bg-indigo-950",
		},
	];

	return (
		<div className="space-y-6">
			{/* Header */}
			<div>
				<Title as="h1" className="text-3xl font-bold">
					Manage Projects
				</Title>
				<Text className="text-muted-foreground">
					Comprehensive project management tools for timelines, tasks, documents, and more
				</Text>
			</div>

			{/* Management Cards Grid */}
			<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
				{managementCards.map((card) => (
					<Card
						key={card.path}
						className="hover:shadow-lg transition-all duration-200 cursor-pointer group"
						onClick={() => navigate(card.path)}
					>
						<CardHeader>
							<div
								className={`w-16 h-16 ${card.bgColor} rounded-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}
							>
								<Icon icon={card.icon} size={32} className={card.color} />
							</div>
							<CardTitle className="text-xl">{card.title}</CardTitle>
						</CardHeader>
						<CardContent>
							<Text variant="body2" className="text-muted-foreground mb-4">
								{card.description}
							</Text>
							<Button
								className="w-full"
								variant="outline"
								onClick={(e) => {
									e.stopPropagation();
									navigate(card.path);
								}}
							>
								<Icon icon="solar:arrow-right-bold-duotone" size={16} className="mr-2" />
								Open {card.title}
							</Button>
						</CardContent>
					</Card>
				))}
			</div>

			{/* Quick Stats */}
			<div className="grid grid-cols-1 md:grid-cols-4 gap-4">
				<Card>
					<CardContent className="p-6">
						<div className="flex items-center justify-between">
							<div>
								<Text variant="body2" className="text-muted-foreground mb-1">
									Total Projects
								</Text>
								<Title as="h3" className="text-2xl font-bold">
									-
								</Title>
							</div>
							<Icon icon="solar:folder-bold-duotone" size={32} className="text-blue-500" />
						</div>
					</CardContent>
				</Card>
				<Card>
					<CardContent className="p-6">
						<div className="flex items-center justify-between">
							<div>
								<Text variant="body2" className="text-muted-foreground mb-1">
									Active Tasks
								</Text>
								<Title as="h3" className="text-2xl font-bold">
									-
								</Title>
							</div>
							<Icon icon="solar:checklist-bold-duotone" size={32} className="text-green-500" />
						</div>
					</CardContent>
				</Card>
				<Card>
					<CardContent className="p-6">
						<div className="flex items-center justify-between">
							<div>
								<Text variant="body2" className="text-muted-foreground mb-1">
									Documents
								</Text>
								<Title as="h3" className="text-2xl font-bold">
									-
								</Title>
							</div>
							<Icon icon="solar:document-bold-duotone" size={32} className="text-purple-500" />
						</div>
					</CardContent>
				</Card>
				<Card>
					<CardContent className="p-6">
						<div className="flex items-center justify-between">
							<div>
								<Text variant="body2" className="text-muted-foreground mb-1">
									Ongoing Projects
								</Text>
								<Title as="h3" className="text-2xl font-bold">
									-
								</Title>
							</div>
							<Icon icon="solar:play-circle-bold-duotone" size={32} className="text-orange-500" />
						</div>
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
