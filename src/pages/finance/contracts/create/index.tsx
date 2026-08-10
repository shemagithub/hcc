import { useState } from "react";
import { useNavigate } from "react-router";
import { DocumentAttachmentField } from "@/components/document-attachment/attachment-field";
import { Icon } from "@/components/icon";
import contractService from "@/api/services/contractService";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Textarea } from "@/ui/textarea";
import { Text } from "@/ui/typography";
import { toast } from "sonner";
import { useContractBasePath } from "@/hooks/use-contract-base-path";

export default function CreateContractPage() {
	const navigate = useNavigate();
	const basePath = useContractBasePath();
	const [isSaving, setIsSaving] = useState(false);
	const [form, setForm] = useState({
		title: "",
		clientName: "",
		totalValue: 0,
		currency: "USD",
		startDate: "",
		endDate: "",
		paymentTerms: "",
		contractDocument: null as string | null,
		contractDocumentName: null as string | null,
		supportingDocument: null as string | null,
		supportingDocumentName: null as string | null,
	});

	const handleCreate = async () => {
		if (!form.title || !form.clientName || !form.startDate || !form.endDate) {
			toast.error("Title, client, start date, and end date are required");
			return;
		}

		setIsSaving(true);
		try {
			const contract = await contractService.createContract({
				...form,
				status: "draft",
				renewalStatus: "none",
			});
			toast.success("Contract created");
			navigate(`${basePath}/${contract.id}`);
		} catch (error: any) {
			console.error("Error creating contract:", error);
			toast.error(error.message || "Failed to create contract");
		} finally {
			setIsSaving(false);
		}
	};

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">New Contract</h1>
					<Text className="text-gray-600 mt-1">Create a contract manually with document attachments</Text>
				</div>
				<Button variant="outline" onClick={() => navigate(basePath)}>
					<Icon icon="solar:arrow-left-bold-duotone" className="mr-2 h-4 w-4" />
					Back
				</Button>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>Contract Information</CardTitle>
					<CardDescription>Enter the core contract details</CardDescription>
				</CardHeader>
				<CardContent className="grid gap-4 md:grid-cols-2">
					<div className="space-y-2 md:col-span-2">
						<Label>Title</Label>
						<Input value={form.title} onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))} />
					</div>
					<div className="space-y-2">
						<Label>Client</Label>
						<Input
							value={form.clientName}
							onChange={(e) => setForm((prev) => ({ ...prev, clientName: e.target.value }))}
						/>
					</div>
					<div className="space-y-2">
						<Label>Total Value</Label>
						<Input
							type="number"
							min={0}
							value={form.totalValue}
							onChange={(e) => setForm((prev) => ({ ...prev, totalValue: Number(e.target.value) }))}
						/>
					</div>
					<div className="space-y-2">
						<Label>Start Date</Label>
						<Input
							type="date"
							value={form.startDate}
							onChange={(e) => setForm((prev) => ({ ...prev, startDate: e.target.value }))}
						/>
					</div>
					<div className="space-y-2">
						<Label>End Date</Label>
						<Input
							type="date"
							value={form.endDate}
							onChange={(e) => setForm((prev) => ({ ...prev, endDate: e.target.value }))}
						/>
					</div>
					<div className="space-y-2 md:col-span-2">
						<Label>Payment Terms</Label>
						<Textarea
							value={form.paymentTerms}
							onChange={(e) => setForm((prev) => ({ ...prev, paymentTerms: e.target.value }))}
						/>
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Attachments</CardTitle>
				</CardHeader>
				<CardContent className="grid gap-6 lg:grid-cols-2">
					<DocumentAttachmentField
						label="Signed Contract"
						fileData={form.contractDocument}
						fileName={form.contractDocumentName}
						viewerId="new-contract-main"
						defaultName="signed-contract"
						editable
						onChange={({ fileData, fileName }) =>
							setForm((prev) => ({
								...prev,
								contractDocument: fileData,
								contractDocumentName: fileName,
							}))
						}
					/>
					<DocumentAttachmentField
						label="Supporting Document"
						fileData={form.supportingDocument}
						fileName={form.supportingDocumentName}
						viewerId="new-contract-support"
						defaultName="supporting-document"
						editable
						onChange={({ fileData, fileName }) =>
							setForm((prev) => ({
								...prev,
								supportingDocument: fileData,
								supportingDocumentName: fileName,
							}))
						}
					/>
				</CardContent>
			</Card>

			<div className="flex justify-end">
				<Button onClick={handleCreate} disabled={isSaving}>
					{isSaving ? "Creating..." : "Create Contract"}
				</Button>
			</div>
		</div>
	);
}
