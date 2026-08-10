import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Input } from "@/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { Text, Title } from "@/ui/typography";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/ui/dialog";
import { Label } from "@/ui/label";
import { Textarea } from "@/ui/textarea";
import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";
import documentService, { type Document, type CreateDocumentRequest } from "@/api/services/documentService";
import projectService, { type Project } from "@/api/services/projectService";
import { useStaffInfo } from "@/store/staffStore";
import { useConfirm } from "@/components/confirm-dialog";

const fileTypes = ["all", "pdf", "word", "excel", "image", "archive", "other"];
const permissionLevels = ["all", "view_only", "view_edit", "full_access"];

export default function Documents() {
	const navigate = useNavigate();
	const [searchParams] = useSearchParams();
	const { confirm } = useConfirm();
	const staffInfo = useStaffInfo();
	const fileInputRef = useRef<HTMLInputElement | null>(null);
	const [searchTerm, setSearchTerm] = useState("");
	const [projectFilter, setProjectFilter] = useState<string>(searchParams.get("projectId") || "all");
	const [typeFilter, setTypeFilter] = useState("all");
	const [permissionFilter, setPermissionFilter] = useState("all");
	const [viewMode, setViewMode] = useState("grid");
	const [showUpload, setShowUpload] = useState(false);
	const [isLoadingDocuments, setIsLoadingDocuments] = useState(false);
	const [isLoadingProjects, setIsLoadingProjects] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isDragging, setIsDragging] = useState(false);
	const [documents, setDocuments] = useState<Document[]>([]);
	const [projects, setProjects] = useState<Project[]>([]);
	const [stats, setStats] = useState({ total: 0, active: 0, archived: 0, pending: 0, pdfCount: 0, sharedCount: 0 });

	const [uploadForm, setUploadForm] = useState<CreateDocumentRequest & { file: File | null }>({
		name: "",
		description: "",
		projectId: undefined,
		fileType: "",
		fileSize: "",
		fileData: "",
		permissions: "view_only",
		status: "active",
		uploadedByName: staffInfo.firstName && staffInfo.lastName ? `${staffInfo.firstName} ${staffInfo.lastName}` : "",
		file: null,
	});

	// Load documents
	const loadDocuments = async () => {
		try {
			setIsLoadingDocuments(true);
			const projectId = projectFilter !== "all" ? parseInt(projectFilter) : undefined;
			const response = await documentService.getDocuments({
				projectId,
				limit: 100,
			});
			if (response.success && response.data) {
				setDocuments(response.data);
				if (response.stats) {
					setStats(response.stats);
				}
			}
		} catch (error: any) {
			console.error("Error loading documents:", error);
			toast.error(error.message || "Failed to load documents");
		} finally {
			setIsLoadingDocuments(false);
		}
	};

	// Load projects
	const loadProjects = async () => {
		try {
			setIsLoadingProjects(true);
			const response = await projectService.getProjects({ limit: 100 });
			if (response.success && response.data) {
				setProjects(response.data);
			}
		} catch (error: any) {
			console.error("Error loading projects:", error);
			toast.error(error.message || "Failed to load projects");
		} finally {
			setIsLoadingProjects(false);
		}
	};

	useEffect(() => {
		loadDocuments();
		loadProjects();
	}, [projectFilter]);

	// Filter documents based on search and filters
	const filteredDocuments = documents.filter((doc) => {
		const matchesSearch =
			doc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
			doc.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
			doc.uploadedByName?.toLowerCase().includes(searchTerm.toLowerCase());

		const matchesType =
			typeFilter === "all" ||
			(typeFilter === "pdf" && doc.fileType?.toLowerCase().includes("pdf")) ||
			(typeFilter === "word" &&
				(doc.fileType?.toLowerCase().includes("word") || doc.fileType?.toLowerCase().includes("document"))) ||
			(typeFilter === "excel" &&
				(doc.fileType?.toLowerCase().includes("excel") || doc.fileType?.toLowerCase().includes("spreadsheet"))) ||
			(typeFilter === "image" && doc.fileType?.toLowerCase().startsWith("image/")) ||
			(typeFilter === "archive" &&
				(doc.fileType?.toLowerCase().includes("zip") || doc.fileType?.toLowerCase().includes("rar")));

		const matchesPermission = permissionFilter === "all" || doc.permissions === permissionFilter;

		return matchesSearch && matchesType && matchesPermission;
	});

	const getFileTypeIcon = (type: string | null | undefined) => {
		if (!type) return "solar:file-bold-duotone";
		const lowerType = type.toLowerCase();
		if (lowerType.includes("pdf")) return "solar:file-text-bold-duotone";
		if (lowerType.includes("word") || lowerType.includes("document")) return "solar:document-bold-duotone";
		if (lowerType.includes("excel") || lowerType.includes("spreadsheet")) return "solar:chart-square-bold-duotone";
		if (lowerType.startsWith("image/")) return "solar:gallery-bold-duotone";
		if (lowerType.includes("zip") || lowerType.includes("rar")) return "solar:archive-bold-duotone";
		return "solar:file-bold-duotone";
	};

	const getFileTypeColor = (type: string | null | undefined) => {
		if (!type) return "text-gray-500";
		const lowerType = type.toLowerCase();
		if (lowerType.includes("pdf")) return "text-red-500";
		if (lowerType.includes("word") || lowerType.includes("document")) return "text-blue-500";
		if (lowerType.includes("excel") || lowerType.includes("spreadsheet")) return "text-green-500";
		if (lowerType.startsWith("image/")) return "text-purple-500";
		if (lowerType.includes("zip") || lowerType.includes("rar")) return "text-orange-500";
		return "text-gray-500";
	};

	const getFileTypeLabel = (type: string | null | undefined) => {
		if (!type) return "Unknown";
		const lowerType = type.toLowerCase();
		if (lowerType.includes("pdf")) return "PDF";
		if (lowerType.includes("word") || lowerType.includes("document")) return "Word";
		if (lowerType.includes("excel") || lowerType.includes("spreadsheet")) return "Excel";
		if (lowerType.startsWith("image/")) return "Image";
		if (lowerType.includes("zip") || lowerType.includes("rar")) return "Archive";
		return type.split("/")[0] || "File";
	};

	const getStatusColor = (status: string) => {
		switch (status) {
			case "active":
				return "bg-green-100 text-green-800";
			case "archived":
				return "bg-gray-100 text-gray-800";
			case "pending":
				return "bg-yellow-100 text-yellow-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const getStatusLabel = (status: string) => {
		switch (status) {
			case "active":
				return "Active";
			case "archived":
				return "Archived";
			case "pending":
				return "Pending";
			default:
				return status;
		}
	};

	const getPermissionLabel = (permission: string) => {
		switch (permission) {
			case "view_only":
				return "View Only";
			case "view_edit":
				return "View & Edit";
			case "full_access":
				return "Full Access";
			default:
				return permission;
		}
	};

	const convertFileToBase64 = (file: File): Promise<string> => {
		return new Promise((resolve, reject) => {
			const reader = new FileReader();
			reader.onload = () => {
				const result = reader.result as string;
				resolve(result);
			};
			reader.onerror = (error) => reject(error);
			reader.readAsDataURL(file);
		});
	};

	const handleFileSelect = async (file: File) => {
		const maxSize = 10 * 1024 * 1024; // 10MB

		if (file.size > maxSize) {
			toast.error(`File "${file.name}" exceeds 10MB limit`);
			return;
		}

		try {
			const base64 = await convertFileToBase64(file);
			const fileType = file.type || "";
			const fileSize = formatFileSize(file.size);

			setUploadForm({
				...uploadForm,
				name: file.name,
				fileType,
				fileSize,
				fileData: base64,
				file,
			});
		} catch (error) {
			console.error(`Error converting file ${file.name}:`, error);
			toast.error(`Failed to process file "${file.name}"`);
		}
	};

	const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		if (e.target.files && e.target.files[0]) {
			handleFileSelect(e.target.files[0]);
		}
		e.target.value = "";
	};

	const handleDragEnter = (e: React.DragEvent) => {
		e.preventDefault();
		e.stopPropagation();
		setIsDragging(true);
	};

	const handleDragLeave = (e: React.DragEvent) => {
		e.preventDefault();
		e.stopPropagation();
		setIsDragging(false);
	};

	const handleDragOver = (e: React.DragEvent) => {
		e.preventDefault();
		e.stopPropagation();
	};

	const handleDrop = (e: React.DragEvent) => {
		e.preventDefault();
		e.stopPropagation();
		setIsDragging(false);

		if (e.dataTransfer.files && e.dataTransfer.files[0]) {
			handleFileSelect(e.dataTransfer.files[0]);
		}
	};

	const formatFileSize = (bytes: number): string => {
		if (bytes === 0) return "0 Bytes";
		const k = 1024;
		const sizes = ["Bytes", "KB", "MB", "GB"];
		const i = Math.floor(Math.log(bytes) / Math.log(k));
		return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
	};

	const handleUploadDocument = async () => {
		if (!uploadForm.name || !uploadForm.fileData) {
			toast.error("Please select a file to upload");
			return;
		}

		try {
			setIsSubmitting(true);
			const { file, ...documentData } = uploadForm;
			const response = await documentService.createDocument(documentData);
			if (response.success) {
				toast.success(response.message || "Document uploaded successfully");
				setShowUpload(false);
				setUploadForm({
					name: "",
					description: "",
					projectId: undefined,
					fileType: "",
					fileSize: "",
					fileData: "",
					permissions: "view_only",
					status: "active",
					uploadedByName:
						staffInfo.firstName && staffInfo.lastName ? `${staffInfo.firstName} ${staffInfo.lastName}` : "",
					file: null,
				});
				loadDocuments();
			} else {
				toast.error(response.message || "Failed to upload document");
			}
		} catch (error: any) {
			console.error("Error uploading document:", error);
			toast.error(error.message || "Failed to upload document");
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleDeleteDocument = async (docId: string | number) => {
		if (!(await confirm("Are you sure you want to delete this document?"))) return;

		try {
			const response = await documentService.deleteDocument(docId);
			if (response.success) {
				toast.success(response.message || "Document deleted successfully");
				loadDocuments();
			} else {
				toast.error(response.message || "Failed to delete document");
			}
		} catch (error: any) {
			console.error("Error deleting document:", error);
			toast.error(error.message || "Failed to delete document");
		}
	};

	const handleViewDocument = (doc: Document) => {
		const documentId = doc.id || doc.dbId;
		if (documentId) {
			// Navigate to document viewer page
			navigate(`/projects/documents/viewer/${documentId}`);
		} else {
			toast.error("Document ID not available");
		}
	};

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<Title as="h1" className="text-3xl font-bold">
						Project Documents
					</Title>
					<Text className="text-muted-foreground">Manage, share, and collaborate on project files and documents</Text>
				</div>
				<div className="flex items-center gap-2">
					<Button variant="outline" onClick={() => setShowUpload(true)} className="flex items-center gap-2">
						<Icon icon="solar:cloud-upload-bold-duotone" size={20} />
						Upload Files
					</Button>
				</div>
			</div>

			{/* Stats Cards */}
			<div className="grid grid-cols-1 md:grid-cols-4 gap-4">
				<Card>
					<CardContent className="p-4">
						<div className="flex items-center gap-2">
							<Icon icon="solar:folder-bold-duotone" size={24} className="text-blue-500" />
							<div>
								<Text className="text-2xl font-bold">{stats.total || documents.length}</Text>
								<Text variant="body2" className="text-muted-foreground">
									Total Files
								</Text>
							</div>
						</div>
					</CardContent>
				</Card>
				<Card>
					<CardContent className="p-4">
						<div className="flex items-center gap-2">
							<Icon icon="solar:file-text-bold-duotone" size={24} className="text-red-500" />
							<div>
								<Text className="text-2xl font-bold">
									{stats.pdfCount || documents.filter((d) => d.fileType?.toLowerCase().includes("pdf")).length}
								</Text>
								<Text variant="body2" className="text-muted-foreground">
									PDF Files
								</Text>
							</div>
						</div>
					</CardContent>
				</Card>
				<Card>
					<CardContent className="p-4">
						<div className="flex items-center gap-2">
							<Icon icon="solar:users-group-rounded-bold-duotone" size={24} className="text-green-500" />
							<div>
								<Text className="text-2xl font-bold">
									{stats.sharedCount || documents.filter((d) => d.permissions === "view_edit").length}
								</Text>
								<Text variant="body2" className="text-muted-foreground">
									Shared Files
								</Text>
							</div>
						</div>
					</CardContent>
				</Card>
				<Card>
					<CardContent className="p-4">
						<div className="flex items-center gap-2">
							<Icon icon="solar:archive-bold-duotone" size={24} className="text-purple-500" />
							<div>
								<Text className="text-2xl font-bold">
									{stats.archived || documents.filter((d) => d.status === "archived").length}
								</Text>
								<Text variant="body2" className="text-muted-foreground">
									Archived
								</Text>
							</div>
						</div>
					</CardContent>
				</Card>
			</div>

			{/* Filters and Search */}
			<Card>
				<CardContent className="p-4">
					<div className="flex flex-col md:flex-row gap-4">
						<div className="flex-1">
							<Input
								placeholder="Search documents by name, description, or uploader..."
								value={searchTerm}
								onChange={(e) => setSearchTerm(e.target.value)}
								className="w-full"
							/>
						</div>
						<Select value={projectFilter} onValueChange={setProjectFilter} disabled={isLoadingProjects}>
							<SelectTrigger className="w-full md:w-48">
								<SelectValue placeholder={isLoadingProjects ? "Loading..." : "Project"} />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">All Projects</SelectItem>
								{projects
									.filter((project) => project.dbId || project.id)
									.map((project) => {
										const projectId = String(project.dbId || project.id);
										return (
											<SelectItem key={projectId} value={projectId}>
												{project.name}
											</SelectItem>
										);
									})}
							</SelectContent>
						</Select>
						<Select value={typeFilter} onValueChange={setTypeFilter}>
							<SelectTrigger className="w-full md:w-32">
								<SelectValue placeholder="Type" />
							</SelectTrigger>
							<SelectContent>
								{fileTypes.map((type) => (
									<SelectItem key={type} value={type}>
										{type === "all" ? "All Types" : type.charAt(0).toUpperCase() + type.slice(1)}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<Select value={permissionFilter} onValueChange={setPermissionFilter}>
							<SelectTrigger className="w-full md:w-40">
								<SelectValue placeholder="Permissions" />
							</SelectTrigger>
							<SelectContent>
								{permissionLevels.map((permission) => (
									<SelectItem key={permission} value={permission}>
										{permission === "all" ? "All Permissions" : getPermissionLabel(permission)}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<div className="flex gap-2">
							<Button
								variant={viewMode === "grid" ? "default" : "outline"}
								onClick={() => setViewMode("grid")}
								size="sm"
							>
								<Icon icon="solar:widget-4-bold-duotone" size={16} />
							</Button>
							<Button
								variant={viewMode === "list" ? "default" : "outline"}
								onClick={() => setViewMode("list")}
								size="sm"
							>
								<Icon icon="solar:list-bold-duotone" size={16} />
							</Button>
						</div>
					</div>
				</CardContent>
			</Card>

			{/* Documents Grid View */}
			{!isLoadingDocuments && viewMode === "grid" && (
				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
					{filteredDocuments.length === 0 ? (
						<div className="col-span-full text-center py-8">
							<Text className="text-muted-foreground">No documents found</Text>
						</div>
					) : (
						filteredDocuments.map((doc) => (
							<Card key={doc.id || doc.dbId} className="hover:shadow-md transition-shadow">
								<CardContent className="p-4">
									<div className="flex items-start gap-3 mb-3">
										<Icon icon={getFileTypeIcon(doc.fileType)} size={32} className={getFileTypeColor(doc.fileType)} />
										<div className="flex-1 min-w-0">
											<Text className="font-semibold truncate" title={doc.name}>
												{doc.name}
											</Text>
											<Text variant="body2" className="text-muted-foreground">
												{doc.projectName || "No Project"}
											</Text>
										</div>
									</div>

									<div className="space-y-2 mb-4">
										{doc.description && (
											<Text variant="body2" className="text-muted-foreground line-clamp-2">
												{doc.description}
											</Text>
										)}
										<div className="flex items-center justify-between text-sm">
											<Text className="text-muted-foreground">{doc.fileSize || "Unknown size"}</Text>
											<Badge className={getStatusColor(doc.status)}>{getStatusLabel(doc.status)}</Badge>
										</div>
										<div className="text-sm text-muted-foreground">Uploaded by {doc.uploadedByName || "Unknown"}</div>
										<div className="text-sm text-muted-foreground">
											{doc.uploadDate ? new Date(doc.uploadDate).toLocaleDateString() : "N/A"}
										</div>
									</div>

									<div className="flex items-center justify-between">
										<div className="flex gap-1">
											<Button variant="ghost" size="sm" title="Preview" onClick={() => handleViewDocument(doc)}>
												<Icon icon="solar:eye-bold-duotone" size={16} />
											</Button>
											{doc.fileData && (
												<Button
													variant="ghost"
													size="sm"
													title="Download"
													onClick={() => {
														const link = document.createElement("a");
														link.href = doc.fileData!;
														link.download = doc.name;
														link.click();
													}}
												>
													<Icon icon="solar:download-bold-duotone" size={16} />
												</Button>
											)}
										</div>
										<Button
											variant="ghost"
											size="sm"
											title="Delete"
											onClick={() => handleDeleteDocument(doc.id || doc.dbId!)}
										>
											<Icon icon="solar:trash-bin-trash-bold-duotone" size={16} />
										</Button>
									</div>
								</CardContent>
							</Card>
						))
					)}
				</div>
			)}

			{/* Documents List View */}
			{!isLoadingDocuments && viewMode === "list" && (
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2">
							<Icon icon="solar:list-bold-duotone" size={20} />
							Documents ({filteredDocuments.length})
						</CardTitle>
					</CardHeader>
					<CardContent>
						{isLoadingDocuments ? (
							<div className="flex items-center justify-center py-8">
								<Icon icon="solar:loading-bold-duotone" className="h-8 w-8 animate-spin" />
							</div>
						) : (
							<div className="overflow-x-auto">
								<Table>
									<TableHeader>
										<TableRow>
											<TableHead>Name</TableHead>
											<TableHead>Project</TableHead>
											<TableHead>Type</TableHead>
											<TableHead>Size</TableHead>
											<TableHead>Uploaded By</TableHead>
											<TableHead>Upload Date</TableHead>
											<TableHead>Permissions</TableHead>
											<TableHead>Status</TableHead>
											<TableHead>Actions</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{filteredDocuments.length === 0 ? (
											<TableRow>
												<TableCell colSpan={9} className="text-center py-8">
													<Text className="text-muted-foreground">No documents found</Text>
												</TableCell>
											</TableRow>
										) : (
											filteredDocuments.map((doc) => (
												<TableRow key={doc.id || doc.dbId}>
													<TableCell>
														<div className="flex items-center gap-3">
															<Icon
																icon={getFileTypeIcon(doc.fileType)}
																size={20}
																className={getFileTypeColor(doc.fileType)}
															/>
															<div>
																<Text className="font-medium">{doc.name}</Text>
																{doc.description && (
																	<Text variant="body2" className="text-muted-foreground">
																		{doc.description}
																	</Text>
																)}
															</div>
														</div>
													</TableCell>
													<TableCell>
														<Text>{doc.projectName || "No Project"}</Text>
													</TableCell>
													<TableCell>
														<Badge variant="outline">{getFileTypeLabel(doc.fileType)}</Badge>
													</TableCell>
													<TableCell>
														<Text>{doc.fileSize || "Unknown"}</Text>
													</TableCell>
													<TableCell>
														<Text>{doc.uploadedByName || "Unknown"}</Text>
													</TableCell>
													<TableCell>
														<Text>{doc.uploadDate ? new Date(doc.uploadDate).toLocaleDateString() : "N/A"}</Text>
													</TableCell>
													<TableCell>
														<Badge variant="outline">{getPermissionLabel(doc.permissions)}</Badge>
													</TableCell>
													<TableCell>
														<Badge className={getStatusColor(doc.status)}>{getStatusLabel(doc.status)}</Badge>
													</TableCell>
													<TableCell>
														<div className="flex items-center gap-2">
															<Button variant="ghost" size="sm" title="Preview" onClick={() => handleViewDocument(doc)}>
																<Icon icon="solar:eye-bold-duotone" size={16} />
															</Button>
															{doc.fileData && (
																<Button
																	variant="ghost"
																	size="sm"
																	title="Download"
																	onClick={() => {
																		const link = document.createElement("a");
																		link.href = doc.fileData!;
																		link.download = doc.name;
																		link.click();
																	}}
																>
																	<Icon icon="solar:download-bold-duotone" size={16} />
																</Button>
															)}
															<Button
																variant="ghost"
																size="sm"
																title="Delete"
																onClick={() => handleDeleteDocument(doc.id || doc.dbId!)}
															>
																<Icon icon="solar:trash-bin-trash-bold-duotone" size={16} />
															</Button>
														</div>
													</TableCell>
												</TableRow>
											))
										)}
									</TableBody>
								</Table>
							</div>
						)}
					</CardContent>
				</Card>
			)}

			{/* Loading State */}
			{isLoadingDocuments && (
				<Card>
					<CardContent className="p-8 text-center">
						<Icon icon="solar:loading-bold-duotone" className="h-8 w-8 animate-spin mx-auto mb-4" />
						<Text className="text-muted-foreground">Loading documents...</Text>
					</CardContent>
				</Card>
			)}

			{/* Upload Modal */}
			<Dialog open={showUpload} onOpenChange={setShowUpload}>
				<DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
					<DialogHeader>
						<DialogTitle>Upload Document</DialogTitle>
						<DialogDescription>Upload a new document to the project</DialogDescription>
					</DialogHeader>
					<div className="space-y-4">
						{/* File Upload Area */}
						<div
							onDragEnter={handleDragEnter}
							onDragOver={handleDragOver}
							onDragLeave={handleDragLeave}
							onDrop={handleDrop}
							onClick={() => {
								if (fileInputRef.current) {
									fileInputRef.current.click();
								}
							}}
							className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
								isDragging
									? "border-primary bg-primary/10"
									: "border-gray-300 hover:border-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900"
							}`}
						>
							<input ref={fileInputRef} type="file" className="hidden" onChange={handleFileInputChange} accept="*/*" />
							<Icon
								icon={isDragging ? "solar:cloud-storage-bold-duotone" : "solar:cloud-upload-bold-duotone"}
								size={48}
								className={`mx-auto mb-4 ${isDragging ? "text-primary" : "text-gray-400"}`}
							/>
							<Text className="font-semibold mb-2">
								{isDragging ? "Drop file here" : uploadForm.file ? uploadForm.file.name : "Upload Document"}
							</Text>
							<Text variant="body2" className="text-muted-foreground mb-4">
								Drag and drop files here, or click to select files
							</Text>
							{uploadForm.file && (
								<div className="mt-4 p-3 bg-muted/30 rounded-lg">
									<Text className="text-sm font-medium">{uploadForm.file.name}</Text>
									<Text variant="body2" className="text-muted-foreground">
										{uploadForm.fileSize} • {getFileTypeLabel(uploadForm.fileType)}
									</Text>
								</div>
							)}
							<Text variant="body2" className="text-muted-foreground mt-2">
								Supports any file type (Max 10MB)
							</Text>
						</div>

						<div className="space-y-2">
							<Label htmlFor="doc-name">Document Name *</Label>
							<Input
								id="doc-name"
								value={uploadForm.name}
								onChange={(e) => setUploadForm({ ...uploadForm, name: e.target.value })}
								placeholder="Enter document name"
								required
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="doc-description">Description</Label>
							<Textarea
								id="doc-description"
								value={uploadForm.description}
								onChange={(e) => setUploadForm({ ...uploadForm, description: e.target.value })}
								placeholder="Enter document description"
								rows={3}
							/>
						</div>
						<div className="grid grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label htmlFor="doc-project">Project</Label>
								<Select
									value={uploadForm.projectId?.toString() || "__none__"}
									onValueChange={(value) =>
										setUploadForm({ ...uploadForm, projectId: value !== "__none__" ? parseInt(value) : undefined })
									}
									disabled={isLoadingProjects}
								>
									<SelectTrigger id="doc-project">
										<SelectValue placeholder="Select project" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="__none__">No Project</SelectItem>
										{projects
											.filter((project) => project.dbId || project.id)
											.map((project) => {
												const projectId = String(project.dbId || project.id);
												return (
													<SelectItem key={projectId} value={projectId}>
														{project.name}
													</SelectItem>
												);
											})}
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-2">
								<Label htmlFor="doc-permissions">Permissions</Label>
								<Select
									value={uploadForm.permissions}
									onValueChange={(value: any) => setUploadForm({ ...uploadForm, permissions: value })}
								>
									<SelectTrigger id="doc-permissions">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="view_only">View Only</SelectItem>
										<SelectItem value="view_edit">View & Edit</SelectItem>
										<SelectItem value="full_access">Full Access</SelectItem>
									</SelectContent>
								</Select>
							</div>
						</div>
						<div className="flex justify-end gap-2">
							<Button variant="outline" onClick={() => setShowUpload(false)}>
								Cancel
							</Button>
							<Button onClick={handleUploadDocument} disabled={isSubmitting || !uploadForm.fileData}>
								{isSubmitting ? (
									<>
										<Icon icon="solar:loading-bold-duotone" className="mr-2 h-4 w-4 animate-spin" />
										Uploading...
									</>
								) : (
									<>
										<Icon icon="solar:cloud-upload-bold-duotone" className="mr-2 h-4 w-4" />
										Upload Document
									</>
								)}
							</Button>
						</div>
					</div>
				</DialogContent>
			</Dialog>
		</div>
	);
}
