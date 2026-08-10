import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Button } from "@/ui/button";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Textarea } from "@/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Icon } from "@/components/icon";
import { Text } from "@/ui/typography";
import { toast } from "sonner";
import expenseService, { type CreateExpenseRequest } from "@/api/services/expenseService";
import projectService from "@/api/services/projectService";
import { useCurrencyFormat } from "@/hooks/use-currency-format";

const expenseCategories = [
	"Personnel",
	"Transport & Fuel",
	"Field Activities",
	"Consultants",
	"Materials",
	"Equipment",
	"Other",
] as const;

export default function AddExpensePage() {
	const navigate = useNavigate();
	const location = useLocation();
	const { formatCurrency } = useCurrencyFormat();
	const fileInputRef = useRef<HTMLInputElement | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLoadingProjects, setIsLoadingProjects] = useState(false);
	const [isUploadingFile, setIsUploadingFile] = useState(false);
	const [projects, setProjects] = useState<any[]>([]);
	const [selectedFile, setSelectedFile] = useState<File | null>(null);
	const [isDragging, setIsDragging] = useState(false);

	const [formData, setFormData] = useState<CreateExpenseRequest>({
		category: "Other",
		description: "",
		amount: 0,
		currency: "USD",
		expenseDate: new Date().toISOString().split("T")[0],
		status: "pending",
		projectId: null,
		vendor: null,
		invoiceNumber: null,
		receiptPath: null,
		receiptData: null,
		receiptName: null,
		receiptType: null,
		receiptSize: null,
	});

	useEffect(() => {
		loadProjects();
	}, []);

	useEffect(() => {
		const params = new URLSearchParams(location.search);
		const categoryFromUrl = params.get("category") as CreateExpenseRequest["category"] | null;
		if (categoryFromUrl && expenseCategories.includes(categoryFromUrl)) {
			setFormData((prev) => ({ ...prev, category: categoryFromUrl }));
		}
	}, [location.search]);

	const loadProjects = async () => {
		try {
			setIsLoadingProjects(true);
			const response = await projectService.getProjects({ limit: 1000 });
			if (response.success && response.data) {
				setProjects(response.data);
			}
		} catch (error: any) {
			console.error("Error loading projects:", error);
			toast.error("Failed to load projects");
		} finally {
			setIsLoadingProjects(false);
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

	const formatFileSize = (bytes: number): string => {
		if (bytes === 0) return "0 Bytes";
		const k = 1024;
		const sizes = ["Bytes", "KB", "MB", "GB"];
		const i = Math.floor(Math.log(bytes) / Math.log(k));
		return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
	};

	const handleFileSelect = async (file: File) => {
		// Increased limit to 200MB to match document upload limits
		// Base64 encoding increases size by ~33%, so 200MB becomes ~267MB
		// MySQL max_allowed_packet is set to 300MB, so this is safe
		const maxSize = 200 * 1024 * 1024; // 200MB limit

		if (file.size > maxSize) {
			toast.error(`File "${file.name}" exceeds 200MB limit. Please upload a smaller file.`);
			return;
		}

		try {
			setIsUploadingFile(true);

			// Show progress for large files
			if (file.size > 10 * 1024 * 1024) {
				toast.info(`Processing large file "${file.name}" (${formatFileSize(file.size)})...`, {
					duration: 3000,
				});
			}

			const base64 = await convertFileToBase64(file);

			// Extract base64 data (remove data URL prefix if present)
			const base64Data = base64.includes(",") ? base64.split(",")[1] : base64;

			// No size check here - let the backend handle it with proper max_allowed_packet setting
			// The backend will set max_allowed_packet to 300MB, which can handle files up to ~200MB

			setSelectedFile(file);
			setFormData({
				...formData,
				receiptData: base64Data,
				receiptName: file.name,
				receiptType: file.type || "application/octet-stream",
				receiptSize: formatFileSize(file.size),
			});

			toast.success(`File "${file.name}" ready to upload`);
		} catch (error) {
			console.error(`Error converting file ${file.name}:`, error);
			toast.error(`Failed to process file "${file.name}"`);
		} finally {
			setIsUploadingFile(false);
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

	const handleRemoveFile = () => {
		setSelectedFile(null);
		setFormData({
			...formData,
			receiptData: null,
			receiptName: null,
			receiptType: null,
			receiptSize: null,
		});
		if (fileInputRef.current) {
			fileInputRef.current.value = "";
		}
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		// Validation
		if (!formData.category || !formData.description || !formData.amount || !formData.expenseDate) {
			toast.error("Please fill in all required fields");
			return;
		}

		if (formData.amount <= 0) {
			toast.error("Amount must be greater than 0");
			return;
		}

		try {
			setIsSubmitting(true);
			const response = await expenseService.createExpense(formData);
			if (response.success) {
				toast.success("Expense created successfully");
				navigate("/finance/expenses");
			} else {
				toast.error(response.message || "Failed to create expense");
			}
		} catch (error: any) {
			console.error("Error creating expense:", error);
			toast.error(error.message || "Failed to create expense");
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Add Expense</h1>
					<Text className="text-gray-600 mt-1">Record a new business expense</Text>
				</div>
				<Button variant="outline" onClick={() => navigate("/finance/expenses")}>
					<Icon icon="solar:arrow-left-bold-duotone" size={18} className="mr-2" />
					Back to Expenses
				</Button>
			</div>

			<form onSubmit={handleSubmit}>
				<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
					{/* Expense Form */}
					<Card>
						<CardHeader>
							<CardTitle className="flex items-center gap-2">
								<Icon icon="solar:receipt-add-bold-duotone" size={20} />
								Expense Details
							</CardTitle>
						</CardHeader>
						<CardContent className="space-y-6">
							<div>
								<Label htmlFor="category">
									Category <span className="text-destructive">*</span>
								</Label>
								<Select
									value={formData.category}
									onValueChange={(value: any) => setFormData({ ...formData, category: value })}
								>
									<SelectTrigger id="category">
										<SelectValue placeholder="Select category" />
									</SelectTrigger>
									<SelectContent>
										{expenseCategories.map((category) => (
											<SelectItem key={category} value={category}>
												{category}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>

							<div>
								<Label htmlFor="description">
									Description <span className="text-destructive">*</span>
								</Label>
								<Textarea
									id="description"
									placeholder="Enter expense description..."
									value={formData.description || ""}
									onChange={(e) => setFormData({ ...formData, description: e.target.value })}
									required
									rows={3}
								/>
							</div>

							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								<div>
									<Label htmlFor="amount">
										Amount <span className="text-destructive">*</span>
									</Label>
									<Input
										id="amount"
										type="number"
										placeholder="0.00"
										min="0"
										step="0.01"
										value={formData.amount || ""}
										onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
										required
									/>
								</div>
								<div>
									<Label htmlFor="expense-date">
										Expense Date <span className="text-destructive">*</span>
									</Label>
									<Input
										id="expense-date"
										type="date"
										value={formData.expenseDate}
										onChange={(e) => setFormData({ ...formData, expenseDate: e.target.value })}
										required
									/>
								</div>
							</div>

							<div>
								<Label htmlFor="project">Project</Label>
								<Select
									value={formData.projectId?.toString() || "placeholder"}
									onValueChange={(value) =>
										setFormData({ ...formData, projectId: value === "placeholder" ? null : parseInt(value) })
									}
									disabled={isLoadingProjects}
								>
									<SelectTrigger id="project">
										<SelectValue placeholder={isLoadingProjects ? "Loading projects..." : "Select project"} />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="placeholder">None</SelectItem>
										{projects
											.filter((project) => project.id || project.dbId)
											.map((project) => {
												const projectId = String(project.id || project.dbId);
												return (
													<SelectItem key={projectId} value={projectId}>
														{project.name}
													</SelectItem>
												);
											})}
									</SelectContent>
								</Select>
							</div>

							<div>
								<Label htmlFor="vendor">Vendor/Supplier</Label>
								<Input
									id="vendor"
									placeholder="Enter vendor name"
									value={formData.vendor || ""}
									onChange={(e) => setFormData({ ...formData, vendor: e.target.value || null })}
								/>
							</div>

							<div>
								<Label htmlFor="invoice-number">Invoice Number</Label>
								<Input
									id="invoice-number"
									placeholder="Enter invoice number (optional)"
									value={formData.invoiceNumber || ""}
									onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value || null })}
								/>
							</div>

							<div>
								<Label htmlFor="status">Status</Label>
								<Select
									value={formData.status}
									onValueChange={(value: any) => setFormData({ ...formData, status: value })}
								>
									<SelectTrigger id="status">
										<SelectValue placeholder="Select status" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="draft">Draft</SelectItem>
										<SelectItem value="pending">Pending</SelectItem>
										<SelectItem value="approved">Approved</SelectItem>
										<SelectItem value="rejected">Rejected</SelectItem>
									</SelectContent>
								</Select>
							</div>

							{/* Receipt Upload */}
							<div>
								<Label htmlFor="receipt">Receipt Upload</Label>
								<div
									className={`mt-2 border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
										isDragging
											? "border-primary bg-primary/5"
											: selectedFile
												? "border-green-500 bg-green-50"
												: "border-gray-300 hover:border-gray-400"
									}`}
									onDragEnter={handleDragEnter}
									onDragOver={handleDragOver}
									onDragLeave={handleDragLeave}
									onDrop={handleDrop}
								>
									{selectedFile ? (
										<div className="space-y-2">
											<Icon icon="solar:file-check-bold-duotone" size={48} className="mx-auto text-green-500" />
											<Text className="font-medium">{selectedFile.name}</Text>
											<Text variant="body2" className="text-muted-foreground">
												{formData.receiptSize}
											</Text>
											<Button type="button" variant="outline" size="sm" onClick={handleRemoveFile} className="mt-2">
												<Icon icon="solar:trash-bin-trash-bold-duotone" size={16} className="mr-2" />
												Remove File
											</Button>
										</div>
									) : (
										<div className="space-y-2">
											<Icon icon="solar:file-plus-bold-duotone" size={48} className="mx-auto text-gray-400" />
											<Text className="text-sm text-gray-600">Drag and drop a receipt here, or click to browse</Text>
											<Text variant="body2" className="text-muted-foreground">
												Supports images and PDFs (max 200MB)
											</Text>
											<Button
												type="button"
												variant="outline"
												size="sm"
												onClick={() => fileInputRef.current?.click()}
												disabled={isUploadingFile}
											>
												{isUploadingFile ? (
													<>
														<Icon icon="solar:loading-circle-bold-duotone" size={16} className="mr-2 animate-spin" />
														Processing...
													</>
												) : (
													<>
														<Icon icon="solar:upload-bold-duotone" size={16} className="mr-2" />
														Choose File
													</>
												)}
											</Button>
										</div>
									)}
									<input
										ref={fileInputRef}
										id="receipt"
										type="file"
										accept="image/*,.pdf"
										onChange={handleFileInputChange}
										className="hidden"
									/>
								</div>
							</div>

							<div className="flex justify-end gap-3 pt-4">
								<Button type="button" variant="outline" onClick={() => navigate("/finance/expenses")}>
									Cancel
								</Button>
								<Button type="submit" disabled={isSubmitting || isUploadingFile}>
									{isSubmitting ? (
										<>
											<Icon icon="solar:loading-circle-bold-duotone" size={18} className="mr-2 animate-spin" />
											Creating...
										</>
									) : (
										<>
											<Icon icon="solar:receipt-add-bold-duotone" size={18} className="mr-2" />
											Add Expense
										</>
									)}
								</Button>
							</div>
						</CardContent>
					</Card>

					{/* Expense Summary */}
					<Card>
						<CardHeader>
							<CardTitle>Expense Summary</CardTitle>
						</CardHeader>
						<CardContent className="space-y-4">
							<div className="p-4 bg-gray-50 rounded-lg">
								<Text className="font-semibold mb-2">Expense Information</Text>
								<div className="space-y-2">
									<div className="flex justify-between">
										<Text variant="body2">Category:</Text>
										<Text variant="body2" className="font-semibold">
											{formData.category}
										</Text>
									</div>
									<div className="flex justify-between">
										<Text variant="body2">Amount:</Text>
										<Text variant="body2" className="font-semibold">
											{formatCurrency(formData.amount || 0)}
										</Text>
									</div>
									<div className="flex justify-between">
										<Text variant="body2">Date:</Text>
										<Text variant="body2" className="font-semibold">
											{formData.expenseDate ? new Date(formData.expenseDate).toLocaleDateString() : "Not set"}
										</Text>
									</div>
									<div className="flex justify-between">
										<Text variant="body2">Status:</Text>
										<Text variant="body2" className="font-semibold capitalize">
											{formData.status}
										</Text>
									</div>
									{formData.projectId && (
										<div className="flex justify-between">
											<Text variant="body2">Project:</Text>
											<Text variant="body2" className="font-semibold">
												{projects.find((p) => (p.id || p.dbId) === formData.projectId)?.name || "Unknown"}
											</Text>
										</div>
									)}
									{selectedFile && (
										<div className="flex justify-between">
											<Text variant="body2">Receipt:</Text>
											<Text variant="body2" className="font-semibold text-green-600">
												{selectedFile.name}
											</Text>
										</div>
									)}
								</div>
							</div>

							<div className="space-y-3">
								<Text className="font-semibold">Expense Categories</Text>
								<div className="space-y-2">
									{expenseCategories.map((category) => (
										<div key={category} className="flex items-center gap-2">
											<div
												className={`w-2 h-2 rounded-full ${
													category === formData.category ? "bg-primary" : "bg-gray-300"
												}`}
											/>
											<Text variant="body2">{category}</Text>
										</div>
									))}
								</div>
							</div>
						</CardContent>
					</Card>
				</div>
			</form>
		</div>
	);
}
