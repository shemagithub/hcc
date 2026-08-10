import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Button } from "@/ui/button";
import { Badge } from "@/ui/badge";
import { Icon } from "@/components/icon";
import { Text } from "@/ui/typography";
import { Textarea } from "@/ui/textarea";
import { Input } from "@/ui/input";
import { useNavigate } from "react-router";
import { ScrollArea } from "@/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/ui/tabs";
import { Progress } from "@/ui/progress";
import { Switch } from "@/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { toast } from "sonner";
import { useBasePath } from "@/hooks/use-base-path";
import { useStaffInfo } from "@/store/staffStore";
import projectService from "@/api/services/projectService";

interface Message {
	id: string;
	role: "user" | "assistant";
	content: string;
	timestamp: Date;
	sources?: string[];
	confidence?: number;
	explanation?: string;
}

interface ProjectInsight {
	id: string;
	title: string;
	status: "on-track" | "at-risk" | "delayed";
	progress: number;
	priority: "low" | "medium" | "high" | "critical";
	risks: string[];
	nextActions: string[];
}

interface SuggestedAction {
	id: string;
	title: string;
	description: string;
	priority: "low" | "medium" | "high" | "critical";
	category: "task" | "approval" | "review" | "communication";
	dueDate?: string;
}

interface Document {
	id: string;
	name: string;
	type: "report" | "contract" | "design" | "study";
	uploadDate: Date;
	size: string;
	summary?: string;
}

export default function BrainAIAssistant() {
	const navigate = useNavigate();
	const basePath = useBasePath();
	const staff = useStaffInfo();
	const [messages, setMessages] = useState<Message[]>([
		{
			id: "1",
			role: "assistant",
			content: `Hello ${staff.name || "there"}! I'm Brain AI Assistant, your intelligent project management companion. I can help you with:\n\n• Project status & insights\n• Implementation guidance\n• Document analysis\n• Decision support\n• Writing assistance\n• Daily briefings\n\nHow can I assist you today?`,
			timestamp: new Date(),
			confidence: 1.0,
		},
	]);
	const [input, setInput] = useState("");
	const [isTyping, setIsTyping] = useState(false);
	const [activeTab, setActiveTab] = useState("chat");
	const [selectedProject, setSelectedProject] = useState<string | null>(null);
	const [projects, setProjects] = useState<any[]>([]);
	const [projectInsights, setProjectInsights] = useState<ProjectInsight[]>([]);
	const [suggestedActions, setSuggestedActions] = useState<SuggestedAction[]>([]);
	const [documents, setDocuments] = useState<Document[]>([]);
	const [aiSettings, setAiSettings] = useState({
		enableProjectInsights: true,
		enableDocumentAnalysis: true,
		enableDecisionSupport: true,
		enableWritingAssistance: true,
		responseDetailLevel: "balanced" as "brief" | "balanced" | "detailed",
		enableNotifications: true,
	});
	const [dailyBriefing, setDailyBriefing] = useState<any>(null);
	const messagesEndRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
	}, [messages]);

	useEffect(() => {
		loadProjects();
		loadDailyBriefing();
		loadProjectInsights();
		loadSuggestedActions();
	}, []);

	const loadProjects = async () => {
		try {
			const response = await projectService.getProjects({ limit: 50 });
			setProjects(response?.data || []);
			if (response?.data?.length > 0 && !selectedProject) {
				setSelectedProject(response.data[0].id?.toString() || null);
			}
		} catch (error) {
			console.error("Error loading projects:", error);
		}
	};

	const loadDailyBriefing = () => {
		// Simulate daily briefing
		const briefing = {
			tasksDue: 5,
			risks: 2,
			approvalsPending: 3,
			delayedTasks: 1,
			upcomingMilestones: [
				{ name: "Phase 1 Review", date: "2024-01-15", project: "WASAC Project" },
				{ name: "Budget Approval", date: "2024-01-18", project: "RWB Assessment" },
			],
		};
		setDailyBriefing(briefing);
	};

	const loadProjectInsights = () => {
		// Simulate project insights
		const insights: ProjectInsight[] = [
			{
				id: "1",
				title: "WASAC Water Supply Expansion",
				status: "on-track",
				progress: 65,
				priority: "high",
				risks: ["Client feedback pending", "Budget review needed"],
				nextActions: ["Schedule progress review", "Request client feedback"],
			},
			{
				id: "2",
				title: "RWB Infrastructure Assessment",
				status: "at-risk",
				progress: 45,
				priority: "critical",
				risks: ["ESIA documentation delayed", "Resource allocation issue"],
				nextActions: ["Escalate to client", "Request additional resources"],
			},
		];
		setProjectInsights(insights);
	};

	const loadSuggestedActions = () => {
		const actions: SuggestedAction[] = [
			{
				id: "1",
				title: "Review delayed task: ESIA Documentation",
				description: "Task is 2 weeks behind schedule. Consider reallocating resources.",
				priority: "high",
				category: "task",
				dueDate: "2024-01-12",
			},
			{
				id: "2",
				title: "Approve budget reallocation request",
				description: "Pending approval for RWB project budget adjustment.",
				priority: "medium",
				category: "approval",
			},
			{
				id: "3",
				title: "Send weekly progress report to client",
				description: "Weekly update due for WASAC project.",
				priority: "medium",
				category: "communication",
			},
		];
		setSuggestedActions(actions);
	};

	const handleSend = async () => {
		if (!input.trim()) return;

		const userMessage: Message = {
			id: Date.now().toString(),
			role: "user",
			content: input,
			timestamp: new Date(),
		};

		setMessages((prev) => [...prev, userMessage]);
		const userQuery = input;
		setInput("");
		setIsTyping(true);

		// Simulate AI response with context awareness
		setTimeout(() => {
			let response = "";
			let sources: string[] = [];
			let confidence = 0.85;
			let explanation = "";

			// Context-aware responses based on query
			if (userQuery.toLowerCase().includes("status") || userQuery.toLowerCase().includes("progress")) {
				response = `Based on current project data:\n\n• WASAC Project: 65% complete, on-track\n• RWB Assessment: 45% complete, at-risk (ESIA documentation delayed)\n\nKey concerns:\n- RWB project needs immediate attention\n- Client feedback pending for WASAC\n\nRecommended actions:\n1. Escalate RWB delays to client\n2. Follow up on WASAC feedback\n3. Review resource allocation`;
				sources = ["Project Database", "Task Management System"];
				explanation = "Analysis based on real-time project progress data and task status";
			} else if (userQuery.toLowerCase().includes("budget") || userQuery.toLowerCase().includes("cost")) {
				response = `Financial Overview:\n\n• Total Budget: $2.5M\n• Spent: $1.6M (64%)\n• Remaining: $900K\n\nBudget Health:\n- On track for most projects\n- RWB project may need reallocation\n\nRecommendation: Review RWB budget allocation and consider requesting additional funds if scope increases.`;
				sources = ["Finance Module", "Project Budgets"];
				explanation = "Financial data aggregated from project budgets and expense records";
			} else if (userQuery.toLowerCase().includes("delay") || userQuery.toLowerCase().includes("risk")) {
				response = `Risk & Delay Analysis:\n\n🔴 Critical:\n- RWB: ESIA documentation 2 weeks behind\n\n🟡 Medium:\n- WASAC: Client feedback pending (1 week)\n\nActions:\n1. Immediate: Reallocate resources to RWB ESIA task\n2. Follow-up: Schedule meeting with WASAC client\n3. Monitor: Track progress daily`;
				sources = ["Project Timeline", "Risk Register"];
				explanation = "Risk assessment based on project timelines and task dependencies";
			} else if (userQuery.toLowerCase().includes("next") || userQuery.toLowerCase().includes("action")) {
				response = `Priority Actions for Today:\n\n1. ⚠️ HIGH: Review ESIA documentation delay (RWB)\n2. 📋 MEDIUM: Send progress report to WASAC client\n3. ✅ MEDIUM: Approve budget reallocation request\n4. 📞 LOW: Schedule team meeting for next week\n\nWould you like me to create tasks for any of these?`;
				sources = ["Task Management", "Calendar"];
				explanation = "Actions prioritized based on due dates, project status, and dependencies";
			} else if (userQuery.toLowerCase().includes("write") || userQuery.toLowerCase().includes("draft")) {
				response = `I can help you draft:\n\n• Project updates\n• Client progress reports\n• Emails\n• Meeting minutes\n• Executive summaries\n\nWhat would you like me to draft? Please specify:\n- Type of document\n- Recipient\n- Key points to include\n- Tone (formal/technical/executive)`;
				sources = ["AI Writing Assistant"];
				explanation = "Writing assistance available for various document types";
			} else {
				response = `I understand your question. Based on the available project data and your role as ${staff.role || "user"}, here's what I can help with:\n\n• Project status and insights\n• Implementation guidance\n• Document analysis\n• Decision support\n• Writing assistance\n\nCould you be more specific about what you need? For example:\n- "What is the status of the RWB project?"\n- "What tasks are delayed?"\n- "Help me draft a progress report"`;
				sources = ["Project Database", "User Context"];
				explanation = "General response with available assistance options";
			}

			const assistantMessage: Message = {
				id: (Date.now() + 1).toString(),
				role: "assistant",
				content: response,
				timestamp: new Date(),
				sources,
				confidence,
				explanation,
			};
			setMessages((prev) => [...prev, assistantMessage]);
			setIsTyping(false);
		}, 1500);
	};

	const quickActions = [
		{
			label: "Project Status",
			query: "What is the current status of all projects?",
			icon: "solar:chart-square-bold-duotone",
		},
		{ label: "Delayed Tasks", query: "Which tasks are delayed and why?", icon: "solar:clock-circle-bold-duotone" },
		{ label: "Today's Priorities", query: "What should I focus on today?", icon: "solar:star-bold-duotone" },
		{ label: "Budget Analysis", query: "Analyze the current project budgets", icon: "solar:wallet-bold-duotone" },
		{ label: "Draft Report", query: "Help me draft a progress report", icon: "solar:document-text-bold-duotone" },
		{
			label: "Risk Assessment",
			query: "What are the current project risks?",
			icon: "solar:danger-triangle-bold-duotone",
		},
	];

	const handleQuickAction = (query: string) => {
		setInput(query);
		setActiveTab("chat");
	};

	const handleDocumentUpload = () => {
		toast.info("Document upload feature coming soon!");
	};

	const getPriorityColor = (priority: string) => {
		switch (priority) {
			case "critical":
				return "destructive";
			case "high":
				return "warning";
			case "medium":
				return "default";
			case "low":
				return "secondary";
			default:
				return "default";
		}
	};

	const getStatusColor = (status: string) => {
		switch (status) {
			case "on-track":
				return "success";
			case "at-risk":
				return "warning";
			case "delayed":
				return "destructive";
			default:
				return "default";
		}
	};

	return (
		<div className="space-y-6 h-full flex flex-col">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Brain AI Assistant</h1>
					<Text className="text-gray-600 mt-1">
						Your intelligent assistant for project management, finance, and business operations
					</Text>
				</div>
				<div className="flex gap-2">
					<Button variant="outline" onClick={() => navigate(`${basePath}/ai-super-agents`)}>
						<Icon icon="solar:arrow-left-bold-duotone" size={16} className="mr-2" />
						AI Super Agents
					</Button>
					<Button variant="outline" onClick={() => setActiveTab("settings")}>
						<Icon icon="solar:settings-bold-duotone" size={16} className="mr-2" />
						Settings
					</Button>
				</div>
			</div>

			{/* Daily Briefing Card */}
			{dailyBriefing && (
				<Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200">
					<CardHeader>
						<div className="flex items-center justify-between">
							<CardTitle className="flex items-center gap-2">
								<Icon icon="solar:calendar-mark-bold-duotone" size={20} />
								Daily Briefing - {new Date().toLocaleDateString()}
							</CardTitle>
							<Badge variant="info">{staff.role || "User"}</Badge>
						</div>
					</CardHeader>
					<CardContent>
						<div className="grid grid-cols-2 md:grid-cols-4 gap-4">
							<div>
								<Text className="text-sm text-gray-600">Tasks Due</Text>
								<Text className="text-2xl font-bold">{dailyBriefing.tasksDue}</Text>
							</div>
							<div>
								<Text className="text-sm text-gray-600">Risks</Text>
								<Text className="text-2xl font-bold text-red-600">{dailyBriefing.risks}</Text>
							</div>
							<div>
								<Text className="text-sm text-gray-600">Approvals</Text>
								<Text className="text-2xl font-bold text-yellow-600">{dailyBriefing.approvalsPending}</Text>
							</div>
							<div>
								<Text className="text-sm text-gray-600">Delayed</Text>
								<Text className="text-2xl font-bold text-orange-600">{dailyBriefing.delayedTasks}</Text>
							</div>
						</div>
						{dailyBriefing.upcomingMilestones && dailyBriefing.upcomingMilestones.length > 0 && (
							<div className="mt-4 pt-4 border-t">
								<Text className="font-semibold mb-2">Upcoming Milestones:</Text>
								<div className="space-y-1">
									{dailyBriefing.upcomingMilestones.map((milestone: any, index: number) => (
										<Text key={index} className="text-sm">
											• {milestone.name} - {milestone.project} ({milestone.date})
										</Text>
									))}
								</div>
							</div>
						)}
					</CardContent>
				</Card>
			)}

			{/* Main Content Tabs */}
			<Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
				<TabsList className="grid w-full grid-cols-5">
					<TabsTrigger value="chat">Chat</TabsTrigger>
					<TabsTrigger value="insights">Project Insights</TabsTrigger>
					<TabsTrigger value="actions">Suggested Actions</TabsTrigger>
					<TabsTrigger value="documents">Documents</TabsTrigger>
					<TabsTrigger value="settings">AI Settings</TabsTrigger>
				</TabsList>

				{/* Chat Tab */}
				<TabsContent value="chat" className="flex-1 flex flex-col mt-4">
					<div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1">
						{/* Chat Interface - Main */}
						<div className="lg:col-span-2 flex flex-col">
							<Card className="flex-1 flex flex-col">
								<CardHeader>
									<div className="flex items-center justify-between">
										<CardTitle>Chat with Brain AI</CardTitle>
										<Badge variant="success" className="flex items-center gap-1">
											<Icon icon="solar:check-circle-bold-duotone" size={14} />
											Online
										</Badge>
									</div>
								</CardHeader>
								<CardContent className="flex-1 flex flex-col min-h-[500px]">
									<ScrollArea className="flex-1 pr-4">
										<div className="space-y-4">
											{messages.map((message) => (
												<div key={message.id}>
													<div className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
														<div
															className={`max-w-[80%] rounded-lg p-4 ${
																message.role === "user" ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-900"
															}`}
														>
															<Text className="text-sm whitespace-pre-wrap">{message.content}</Text>
															<Text
																className={`text-xs mt-2 ${
																	message.role === "user" ? "text-blue-100" : "text-gray-500"
																}`}
															>
																{message.timestamp.toLocaleTimeString()}
															</Text>
														</div>
													</div>
													{/* AI Explanation & Sources */}
													{message.role === "assistant" && (message.sources || message.explanation) && (
														<div className="mt-2 ml-2 p-2 bg-blue-50 rounded text-xs text-gray-600">
															{message.explanation && (
																<div className="mb-1">
																	<Text className="font-semibold">Explanation:</Text> {message.explanation}
																</div>
															)}
															{message.sources && message.sources.length > 0 && (
																<div>
																	<Text className="font-semibold">Sources:</Text> {message.sources.join(", ")}
																</div>
															)}
															{message.confidence && (
																<div className="mt-1">
																	<Text className="font-semibold">Confidence:</Text>{" "}
																	{Math.round(message.confidence * 100)}%
																</div>
															)}
														</div>
													)}
												</div>
											))}
											{isTyping && (
												<div className="flex justify-start">
													<div className="bg-gray-100 rounded-lg p-4">
														<div className="flex gap-1">
															<div
																className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
																style={{ animationDelay: "0ms" }}
															></div>
															<div
																className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
																style={{ animationDelay: "150ms" }}
															></div>
															<div
																className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
																style={{ animationDelay: "300ms" }}
															></div>
														</div>
													</div>
												</div>
											)}
											<div ref={messagesEndRef} />
										</div>
									</ScrollArea>
									<div className="mt-4 flex gap-2">
										<Textarea
											value={input}
											onChange={(e) => setInput(e.target.value)}
											onKeyDown={(e) => {
												if (e.key === "Enter" && !e.shiftKey) {
													e.preventDefault();
													handleSend();
												}
											}}
											placeholder="Type your message here... (Press Enter to send)"
											className="min-h-[80px]"
										/>
										<Button onClick={handleSend} disabled={!input.trim() || isTyping}>
											<Icon icon="solar:plain-2-bold-duotone" size={20} />
										</Button>
									</div>
								</CardContent>
							</Card>
						</div>

						{/* Sidebar - Quick Actions & Project Selector */}
						<div className="space-y-4">
							{/* Project Selector */}
							<Card>
								<CardHeader>
									<CardTitle className="text-sm">Current Context</CardTitle>
								</CardHeader>
								<CardContent>
									<Select value={selectedProject || undefined} onValueChange={setSelectedProject}>
										<SelectTrigger>
											<SelectValue placeholder="Select project" />
										</SelectTrigger>
										<SelectContent>
											{projects
												.filter((project) => project.id != null && project.id !== "")
												.map((project) => (
													<SelectItem key={project.id} value={String(project.id)}>
														{project.name}
													</SelectItem>
												))}
										</SelectContent>
									</Select>
									<Text className="text-xs text-gray-500 mt-2">AI will use this project context for responses</Text>
								</CardContent>
							</Card>

							{/* Quick Actions */}
							<Card>
								<CardHeader>
									<CardTitle className="text-sm">Quick Actions</CardTitle>
								</CardHeader>
								<CardContent>
									<div className="space-y-2">
										{quickActions.map((action, index) => (
											<Button
												key={index}
												variant="outline"
												className="w-full justify-start h-auto py-2"
												onClick={() => handleQuickAction(action.query)}
											>
												<Icon icon={action.icon} size={16} className="mr-2" />
												<Text className="text-xs">{action.label}</Text>
											</Button>
										))}
									</div>
								</CardContent>
							</Card>
						</div>
					</div>
				</TabsContent>

				{/* Project Insights Tab */}
				<TabsContent value="insights" className="flex-1 mt-4">
					<Card>
						<CardHeader>
							<CardTitle>Project Status & Insights</CardTitle>
						</CardHeader>
						<CardContent>
							<div className="space-y-4">
								{projectInsights.map((insight) => (
									<Card key={insight.id} className="border-l-4 border-l-blue-500">
										<CardContent className="pt-6">
											<div className="flex items-start justify-between mb-4">
												<div>
													<Text className="font-semibold text-lg">{insight.title}</Text>
													<div className="flex items-center gap-2 mt-2">
														<Badge variant={getStatusColor(insight.status) as any}>
															{insight.status.replace("-", " ").toUpperCase()}
														</Badge>
														<Badge variant={getPriorityColor(insight.priority) as any}>
															{insight.priority.toUpperCase()} PRIORITY
														</Badge>
													</div>
												</div>
												<Text className="text-2xl font-bold">{insight.progress}%</Text>
											</div>
											<Progress value={insight.progress} className="mb-4" />
											{insight.risks.length > 0 && (
												<div className="mb-4">
													<Text className="font-semibold text-sm mb-2">Risks:</Text>
													<ul className="list-disc list-inside space-y-1">
														{insight.risks.map((risk, index) => (
															<li key={index} className="text-sm text-gray-600">
																{risk}
															</li>
														))}
													</ul>
												</div>
											)}
											{insight.nextActions.length > 0 && (
												<div>
													<Text className="font-semibold text-sm mb-2">Recommended Actions:</Text>
													<ul className="list-disc list-inside space-y-1">
														{insight.nextActions.map((action, index) => (
															<li key={index} className="text-sm text-gray-600">
																{action}
															</li>
														))}
													</ul>
												</div>
											)}
										</CardContent>
									</Card>
								))}
							</div>
						</CardContent>
					</Card>
				</TabsContent>

				{/* Suggested Actions Tab */}
				<TabsContent value="actions" className="flex-1 mt-4">
					<Card>
						<CardHeader>
							<CardTitle>Suggested Actions</CardTitle>
						</CardHeader>
						<CardContent>
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Action</TableHead>
										<TableHead>Category</TableHead>
										<TableHead>Priority</TableHead>
										<TableHead>Due Date</TableHead>
										<TableHead>Actions</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{suggestedActions.map((action) => (
										<TableRow key={action.id}>
											<TableCell>
												<div>
													<Text className="font-medium">{action.title}</Text>
													<Text className="text-sm text-gray-500">{action.description}</Text>
												</div>
											</TableCell>
											<TableCell>
												<Badge variant="outline">{action.category}</Badge>
											</TableCell>
											<TableCell>
												<Badge variant={getPriorityColor(action.priority) as any}>{action.priority}</Badge>
											</TableCell>
											<TableCell>{action.dueDate || "N/A"}</TableCell>
											<TableCell>
												<Button size="sm" variant="outline">
													<Icon icon="solar:check-circle-bold-duotone" size={14} className="mr-1" />
													Complete
												</Button>
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</CardContent>
					</Card>
				</TabsContent>

				{/* Documents Tab */}
				<TabsContent value="documents" className="flex-1 mt-4">
					<Card>
						<CardHeader>
							<div className="flex items-center justify-between">
								<CardTitle>Document & Knowledge Assistant</CardTitle>
								<Button onClick={handleDocumentUpload}>
									<Icon icon="solar:upload-bold-duotone" size={16} className="mr-2" />
									Upload Document
								</Button>
							</div>
						</CardHeader>
						<CardContent>
							{documents.length === 0 ? (
								<div className="text-center py-12">
									<Icon icon="solar:document-bold-duotone" size={48} className="mx-auto text-gray-400 mb-4" />
									<Text className="text-gray-500">No documents uploaded yet</Text>
									<Text className="text-sm text-gray-400 mt-2">
										Upload documents to analyze, summarize, and extract insights
									</Text>
								</div>
							) : (
								<div className="space-y-2">
									{documents.map((doc) => (
										<Card key={doc.id} className="hover:bg-gray-50">
											<CardContent className="pt-4">
												<div className="flex items-start justify-between">
													<div className="flex-1">
														<Text className="font-medium">{doc.name}</Text>
														<div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
															<Text>{doc.type}</Text>
															<Text>{doc.size}</Text>
															<Text>{doc.uploadDate.toLocaleDateString()}</Text>
														</div>
														{doc.summary && <Text className="text-sm text-gray-600 mt-2">{doc.summary}</Text>}
													</div>
													<Button size="sm" variant="outline">
														<Icon icon="solar:eye-bold-duotone" size={14} className="mr-1" />
														Analyze
													</Button>
												</div>
											</CardContent>
										</Card>
									))}
								</div>
							)}
						</CardContent>
					</Card>
				</TabsContent>

				{/* AI Settings Tab */}
				<TabsContent value="settings" className="flex-1 mt-4">
					<Card>
						<CardHeader>
							<CardTitle>AI Settings & Preferences</CardTitle>
						</CardHeader>
						<CardContent className="space-y-6">
							<div className="space-y-4">
								<div className="flex items-center justify-between">
									<div>
										<Text className="font-medium">Project Insights</Text>
										<Text className="text-sm text-gray-500">Enable real-time project status and insights</Text>
									</div>
									<Switch
										checked={aiSettings.enableProjectInsights}
										onCheckedChange={(checked) => setAiSettings({ ...aiSettings, enableProjectInsights: checked })}
									/>
								</div>
								<div className="flex items-center justify-between">
									<div>
										<Text className="font-medium">Document Analysis</Text>
										<Text className="text-sm text-gray-500">Enable document upload and analysis features</Text>
									</div>
									<Switch
										checked={aiSettings.enableDocumentAnalysis}
										onCheckedChange={(checked) => setAiSettings({ ...aiSettings, enableDocumentAnalysis: checked })}
									/>
								</div>
								<div className="flex items-center justify-between">
									<div>
										<Text className="font-medium">Decision Support</Text>
										<Text className="text-sm text-gray-500">Enable what-if analysis and decision recommendations</Text>
									</div>
									<Switch
										checked={aiSettings.enableDecisionSupport}
										onCheckedChange={(checked) => setAiSettings({ ...aiSettings, enableDecisionSupport: checked })}
									/>
								</div>
								<div className="flex items-center justify-between">
									<div>
										<Text className="font-medium">Writing Assistance</Text>
										<Text className="text-sm text-gray-500">
											Enable AI-assisted writing for reports and communications
										</Text>
									</div>
									<Switch
										checked={aiSettings.enableWritingAssistance}
										onCheckedChange={(checked) => setAiSettings({ ...aiSettings, enableWritingAssistance: checked })}
									/>
								</div>
								<div className="flex items-center justify-between">
									<div>
										<Text className="font-medium">Notifications</Text>
										<Text className="text-sm text-gray-500">Enable daily briefings and smart reminders</Text>
									</div>
									<Switch
										checked={aiSettings.enableNotifications}
										onCheckedChange={(checked) => setAiSettings({ ...aiSettings, enableNotifications: checked })}
									/>
								</div>
							</div>
							<div className="pt-4 border-t">
								<Text className="font-medium mb-2">Response Detail Level</Text>
								<Select
									value={aiSettings.responseDetailLevel}
									onValueChange={(value: any) => setAiSettings({ ...aiSettings, responseDetailLevel: value })}
								>
									<SelectTrigger>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="brief">Brief</SelectItem>
										<SelectItem value="balanced">Balanced</SelectItem>
										<SelectItem value="detailed">Detailed</SelectItem>
									</SelectContent>
								</Select>
								<Text className="text-sm text-gray-500 mt-2">Controls how detailed AI responses are</Text>
							</div>
						</CardContent>
					</Card>
				</TabsContent>
			</Tabs>
		</div>
	);
}
