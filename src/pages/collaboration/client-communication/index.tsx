import mailService from "@/api/services/mailService";
import clientService, { type Client } from "@/api/services/clientService";
import projectService, { type Project } from "@/api/services/projectService";
import documentService, { type Document } from "@/api/services/documentService";
import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Checkbox } from "@/ui/checkbox";
import { Input } from "@/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { Text, Title } from "@/ui/typography";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

const UPDATE_TYPES = [
	"Progress Report",
	"Milestone Approval",
	"Budget Update",
	"Change Request",
	"Completion Report",
	"Project Information",
];

type SentUpdate = {
	id: string;
	client: string;
	project: string;
	updateType: string;
	title: string;
	content: string;
	status: string;
	dateSent: string;
	attachments: string[];
	recipients: string[];
};

function fileToBase64(file: File): Promise<{ filename: string; content: string; contentType: string }> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => {
			const result = String(reader.result || "");
			const match = result.match(/^data:([^;]+);base64,(.+)$/);
			resolve({
				filename: file.name,
				content: match?.[2] || result,
				contentType: match?.[1] || file.type || "application/octet-stream",
			});
		};
		reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
		reader.readAsDataURL(file);
	});
}

export default function ClientCommunication() {
	const [clients, setClients] = useState<Client[]>([]);
	const [projects, setProjects] = useState<Project[]>([]);
	const [documents, setDocuments] = useState<Document[]>([]);
	const [sentUpdates, setSentUpdates] = useState<SentUpdate[]>([]);
	const [loading, setLoading] = useState(true);
	const [sending, setSending] = useState(false);
	const [showCreateUpdate, setShowCreateUpdate] = useState(false);
	const [searchTerm, setSearchTerm] = useState("");

	const [clientId, setClientId] = useState("");
	const [projectId, setProjectId] = useState("");
	const [updateType, setUpdateType] = useState(UPDATE_TYPES[0]);
	const [title, setTitle] = useState("");
	const [message, setMessage] = useState("");
	const [extraRecipients, setExtraRecipients] = useState("");
	const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
	const [uploadFiles, setUploadFiles] = useState<File[]>([]);

	useEffect(() => {
		let cancelled = false;
		async function load() {
			setLoading(true);
			try {
				const [clientsRes, projectsRes] = await Promise.all([
					clientService.getClients({ limit: 200, status: "active" }),
					projectService.getProjects({ limit: 200 }),
				]);
				if (cancelled) return;
				setClients(clientsRes.data || []);
				setProjects(projectsRes.data || []);
			} catch (error) {
				toast.error((error as Error)?.message || "Failed to load clients/projects");
			} finally {
				if (!cancelled) setLoading(false);
			}
		}
		void load();
		return () => {
			cancelled = true;
		};
	}, []);

	const selectedClient = useMemo(() => clients.find((c) => String(c.dbId || c.id) === clientId), [clients, clientId]);

	const filteredProjects = useMemo(() => {
		if (!selectedClient) return projects;
		const name = (selectedClient.company || selectedClient.name || "").toLowerCase();
		const matched = projects.filter((p) => (p.client || "").toLowerCase().includes(name));
		return matched.length > 0 ? matched : projects;
	}, [projects, selectedClient]);

	const selectedProject = useMemo(
		() => projects.find((p) => String(p.dbId || p.id) === projectId),
		[projects, projectId],
	);

	useEffect(() => {
		let cancelled = false;
		async function loadDocs() {
			if (!projectId) {
				setDocuments([]);
				setSelectedDocIds([]);
				return;
			}
			try {
				const project = projects.find((p) => String(p.dbId || p.id) === projectId);
				const numericId = project?.dbId;
				if (!numericId) {
					setDocuments([]);
					return;
				}
				const res = await documentService.getDocuments({
					projectId: numericId,
					status: "active",
					limit: 100,
				});
				if (!cancelled) {
					setDocuments(res.data || []);
					setSelectedDocIds([]);
				}
			} catch {
				if (!cancelled) setDocuments([]);
			}
		}
		void loadDocs();
		return () => {
			cancelled = true;
		};
	}, [projectId, projects]);

	useEffect(() => {
		if (selectedClient?.email) {
			setExtraRecipients((prev) => {
				if (!prev.trim()) return selectedClient.email;
				return prev;
			});
		}
	}, [selectedClient]);

	const filteredUpdates = sentUpdates.filter((update) => {
		if (!searchTerm.trim()) return true;
		const q = searchTerm.toLowerCase();
		return (
			update.title.toLowerCase().includes(q) ||
			update.content.toLowerCase().includes(q) ||
			update.client.toLowerCase().includes(q) ||
			update.project.toLowerCase().includes(q)
		);
	});

	const resetForm = () => {
		setUpdateType(UPDATE_TYPES[0]);
		setTitle("");
		setMessage("");
		setSelectedDocIds([]);
		setUploadFiles([]);
	};

	const toggleDoc = (id: string) => {
		setSelectedDocIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
	};

	const handleSend = async () => {
		if (!selectedClient) {
			toast.error("Select a client");
			return;
		}
		if (!selectedProject) {
			toast.error("Select a project");
			return;
		}
		if (!title.trim() || !message.trim()) {
			toast.error("Title and message are required");
			return;
		}

		const recipients = extraRecipients
			.split(/[,;\s]+/)
			.map((e) => e.trim())
			.filter(Boolean);

		setSending(true);
		try {
			const attachments = [];
			for (const file of uploadFiles.slice(0, 10)) {
				if (file.size > 10 * 1024 * 1024) {
					toast.error(`${file.name} exceeds 10MB`);
					setSending(false);
					return;
				}
				attachments.push(await fileToBase64(file));
			}

			const res = await mailService.sendClientUpdate({
				to: recipients,
				clientId: selectedClient.dbId || selectedClient.id,
				projectId: selectedProject.dbId || selectedProject.id,
				updateType,
				title: title.trim(),
				message: message.trim(),
				documentIds: selectedDocIds,
				attachments,
			});

			const sent: SentUpdate = {
				id: `local-${Date.now()}`,
				client: selectedClient.company || selectedClient.name,
				project: selectedProject.name,
				updateType,
				title: title.trim(),
				content: message.trim(),
				status: "Sent",
				dateSent: new Date().toISOString().slice(0, 10),
				attachments: res.data?.attachmentNames || [],
				recipients: res.data?.to || recipients,
			};
			setSentUpdates((prev) => [sent, ...prev]);
			toast.success(res.message || "Client update sent");
			setShowCreateUpdate(false);
			resetForm();
		} catch (error) {
			toast.error(
				(error as { message?: string; response?: { data?: { message?: string } } })?.response?.data?.message ||
					(error as Error)?.message ||
					"Failed to send client update",
			);
		} finally {
			setSending(false);
		}
	};

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between gap-4 flex-wrap">
				<div>
					<Title as="h1" className="text-3xl font-bold">
						Client Communication
					</Title>
					<Text className="text-muted-foreground mt-1">
						Send clear project updates and files to clients from HCC mail.
					</Text>
				</div>
				<Button onClick={() => setShowCreateUpdate(true)} className="gap-2">
					<Icon icon="solar:letter-unread-bold-duotone" size={18} />
					Send client update
				</Button>
			</div>

			<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
				<Card>
					<CardContent className="pt-6">
						<Text className="text-sm text-muted-foreground">Active clients</Text>
						<p className="text-2xl font-semibold mt-1">{clients.length}</p>
					</CardContent>
				</Card>
				<Card>
					<CardContent className="pt-6">
						<Text className="text-sm text-muted-foreground">Projects</Text>
						<p className="text-2xl font-semibold mt-1">{projects.length}</p>
					</CardContent>
				</Card>
				<Card>
					<CardContent className="pt-6">
						<Text className="text-sm text-muted-foreground">Sent this session</Text>
						<p className="text-2xl font-semibold mt-1">{sentUpdates.length}</p>
					</CardContent>
				</Card>
			</div>

			<Card>
				<CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
					<CardTitle className="flex items-center gap-2">
						<Icon icon="solar:mailbox-bold-duotone" size={20} />
						Sent updates
					</CardTitle>
					<Input
						className="max-w-xs"
						placeholder="Search sent updates..."
						value={searchTerm}
						onChange={(e) => setSearchTerm(e.target.value)}
					/>
				</CardHeader>
				<CardContent>
					{loading ? (
						<div className="py-10 text-center text-muted-foreground">Loading…</div>
					) : filteredUpdates.length === 0 ? (
						<div className="py-10 text-center text-muted-foreground">
							No client emails sent yet in this session. Click <strong>Send client update</strong> to email project
							information and files.
						</div>
					) : (
						<div className="overflow-x-auto">
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Client & project</TableHead>
										<TableHead>Update</TableHead>
										<TableHead>Recipients</TableHead>
										<TableHead>Files</TableHead>
										<TableHead>Status</TableHead>
										<TableHead>Date</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{filteredUpdates.map((update) => (
										<TableRow key={update.id}>
											<TableCell>
												<div>
													<Text className="font-semibold">{update.client}</Text>
													<Text className="text-sm text-muted-foreground">{update.project}</Text>
												</div>
											</TableCell>
											<TableCell>
												<div>
													<Badge variant="secondary" className="mb-1">
														{update.updateType}
													</Badge>
													<Text className="font-medium">{update.title}</Text>
													<Text className="text-sm text-muted-foreground line-clamp-2">{update.content}</Text>
												</div>
											</TableCell>
											<TableCell>
												<div className="space-y-1">
													{update.recipients.map((email) => (
														<Text key={email} className="text-sm">
															{email}
														</Text>
													))}
												</div>
											</TableCell>
											<TableCell>
												{update.attachments.length === 0 ? (
													<Text className="text-sm text-muted-foreground">None</Text>
												) : (
													<div className="space-y-1">
														{update.attachments.map((file) => (
															<Text key={file} className="text-sm truncate max-w-[180px]" title={file}>
																{file}
															</Text>
														))}
													</div>
												)}
											</TableCell>
											<TableCell>
												<Badge className="bg-green-100 text-green-800 hover:bg-green-100">{update.status}</Badge>
											</TableCell>
											<TableCell>{update.dateSent}</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</div>
					)}
				</CardContent>
			</Card>

			{showCreateUpdate && (
				<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
					<Card className="w-full max-w-3xl max-h-[90vh] overflow-y-auto">
						<CardHeader>
							<CardTitle className="flex items-center justify-between gap-3">
								<span>Send client project update</span>
								<Button variant="ghost" size="sm" onClick={() => !sending && setShowCreateUpdate(false)}>
									<Icon icon="solar:close-circle-bold-duotone" size={20} />
								</Button>
							</CardTitle>
						</CardHeader>
						<CardContent>
							<div className="space-y-4">
								<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
									<div>
										<Text className="font-medium mb-2">Client *</Text>
										<Select
											value={clientId}
											onValueChange={(value) => {
												setClientId(value);
												setProjectId("");
											}}
										>
											<SelectTrigger>
												<SelectValue placeholder="Select client" />
											</SelectTrigger>
											<SelectContent>
												{clients.map((client) => (
													<SelectItem key={String(client.dbId || client.id)} value={String(client.dbId || client.id)}>
														{client.company || client.name} ({client.email})
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									</div>
									<div>
										<Text className="font-medium mb-2">Project *</Text>
										<Select value={projectId} onValueChange={setProjectId}>
											<SelectTrigger>
												<SelectValue placeholder="Select project" />
											</SelectTrigger>
											<SelectContent>
												{filteredProjects.map((project) => (
													<SelectItem
														key={String(project.dbId || project.id)}
														value={String(project.dbId || project.id)}
													>
														{project.name}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									</div>
								</div>

								{selectedProject && (
									<div className="rounded-xl border bg-muted/30 p-3 text-sm space-y-1">
										<p>
											<strong>Status:</strong> {selectedProject.status} · <strong>Progress:</strong>{" "}
											{selectedProject.progress}%
										</p>
										<p>
											<strong>Manager:</strong> {selectedProject.manager || "—"} · <strong>Dates:</strong>{" "}
											{selectedProject.startDate} → {selectedProject.endDate}
										</p>
									</div>
								)}

								<div>
									<Text className="font-medium mb-2">Update type *</Text>
									<Select value={updateType} onValueChange={setUpdateType}>
										<SelectTrigger>
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											{UPDATE_TYPES.map((type) => (
												<SelectItem key={type} value={type}>
													{type}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</div>

								<div>
									<Text className="font-medium mb-2">Title *</Text>
									<Input
										value={title}
										onChange={(e) => setTitle(e.target.value)}
										placeholder="e.g. Weekly progress update — Week 6"
									/>
								</div>

								<div>
									<Text className="font-medium mb-2">Message to client *</Text>
									<textarea
										className="w-full h-36 p-3 border rounded-md resize-none bg-background"
										value={message}
										onChange={(e) => setMessage(e.target.value)}
										placeholder="Explain the project status, what was completed, and what happens next..."
									/>
								</div>

								<div>
									<Text className="font-medium mb-2">Recipients</Text>
									<Input
										value={extraRecipients}
										onChange={(e) => setExtraRecipients(e.target.value)}
										placeholder="client@email.com, extra@email.com"
									/>
									<Text className="text-xs text-muted-foreground mt-1">
										Client email is included automatically when selected.
									</Text>
								</div>

								<div>
									<Text className="font-medium mb-2">Attach project files</Text>
									{!projectId ? (
										<Text className="text-sm text-muted-foreground">Select a project to load its documents.</Text>
									) : documents.length === 0 ? (
										<Text className="text-sm text-muted-foreground">
											No project documents found. You can still upload files below.
										</Text>
									) : (
										<div className="max-h-40 overflow-y-auto rounded-lg border divide-y">
											{documents.map((doc) => {
												const id = String(doc.dbId || doc.id);
												const checked = selectedDocIds.includes(id);
												return (
													<label key={id} className="flex items-start gap-3 px-3 py-2 cursor-pointer hover:bg-muted/40">
														<Checkbox checked={checked} onCheckedChange={() => toggleDoc(id)} />
														<span className="min-w-0">
															<span className="block text-sm font-medium truncate">{doc.name}</span>
															<span className="block text-xs text-muted-foreground">
																{doc.fileType || "file"} · {doc.fileSize || "—"}
															</span>
														</span>
													</label>
												);
											})}
										</div>
									)}
								</div>

								<div>
									<Text className="font-medium mb-2">Upload extra files</Text>
									<Input type="file" multiple onChange={(e) => setUploadFiles(Array.from(e.target.files || []))} />
									{uploadFiles.length > 0 && (
										<Text className="text-xs text-muted-foreground mt-1">
											{uploadFiles.length} file(s) selected (max 10MB each)
										</Text>
									)}
								</div>

								<div className="flex justify-end gap-2 pt-2">
									<Button variant="outline" disabled={sending} onClick={() => setShowCreateUpdate(false)}>
										Cancel
									</Button>
									<Button disabled={sending} onClick={() => void handleSend()} className="gap-2">
										{sending ? (
											<>
												<Icon icon="solar:refresh-bold-duotone" size={16} className="animate-spin" />
												Sending…
											</>
										) : (
											<>
												<Icon icon="solar:plain-bold-duotone" size={16} />
												Send email
											</>
										)}
									</Button>
								</div>
							</div>
						</CardContent>
					</Card>
				</div>
			)}
		</div>
	);
}
