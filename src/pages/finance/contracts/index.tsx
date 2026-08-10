import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Button } from "@/ui/button";
import { Badge } from "@/ui/badge";
import { Icon } from "@/components/icon";
import { Input } from "@/ui/input";
import { Text } from "@/ui/typography";
import { Tabs, TabsList, TabsTrigger } from "@/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { toast } from "sonner";
import contractService, { type Contract } from "@/api/services/contractService";
import { useContractBasePath } from "@/hooks/use-contract-base-path";
import { getApprovalStatusLabel, getStepLabel } from "@/utils/contract-approval";

type ContractTab = "all" | "from_proposals" | "draft" | "in_review" | "active";

export default function ContractManagementPage() {
	const navigate = useNavigate();
	const basePath = useContractBasePath();
	const [contracts, setContracts] = useState<Contract[]>([]);
	const [isLoading, setIsLoading] = useState(false);
	const [searchTerm, setSearchTerm] = useState("");
	const [activeTab, setActiveTab] = useState<ContractTab>("all");

	useEffect(() => {
		void loadContracts();
	}, []);

	const loadContracts = async () => {
		try {
			setIsLoading(true);
			const data = await contractService.getContracts();
			setContracts(data);
		} catch (error: any) {
			console.error("Error loading contracts:", error);
			toast.error(error.message || "Failed to load contracts");
			setContracts([]);
		} finally {
			setIsLoading(false);
		}
	};

	const filteredContracts = useMemo(() => {
		let list = contracts;

		switch (activeTab) {
			case "from_proposals":
				list = list.filter((c) => Boolean(c.opportunityId));
				break;
			case "draft":
				list = list.filter((c) => c.approvalStatus === "draft" || c.status === "draft");
				break;
			case "in_review":
				list = list.filter((c) => c.approvalStatus === "in_review");
				break;
			case "active":
				list = list.filter((c) => c.status === "active");
				break;
			default:
				break;
		}

		if (!searchTerm.trim()) return list;

		const q = searchTerm.toLowerCase();
		return list.filter(
			(c) =>
				c.title?.toLowerCase().includes(q) ||
				c.clientName?.toLowerCase().includes(q) ||
				c.contractId?.toLowerCase().includes(q) ||
				c.projectName?.toLowerCase().includes(q),
		);
	}, [contracts, activeTab, searchTerm]);

	const summary = useMemo(() => {
		const active = contracts.filter((c) => c.status === "active");
		const fromProposals = contracts.filter((c) => c.opportunityId);
		const inReview = contracts.filter((c) => c.approvalStatus === "in_review");
		const totalValue = active.reduce((sum, c) => sum + (c.totalValue || 0), 0);

		return {
			total: contracts.length,
			activeCount: active.length,
			fromProposals: fromProposals.length,
			inReview: inReview.length,
			totalValue,
		};
	}, [contracts]);

	return (
		<div className="space-y-6">
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Contract Management</h1>
					<Text className="mt-1 text-gray-600">
						Manage company contracts, won proposals, approvals, and project links
					</Text>
				</div>
				<div className="flex flex-wrap items-center gap-2">
					<Button variant="outline" onClick={() => navigate(`${basePath}/approvals`)}>
						<Icon icon="solar:checklist-bold-duotone" size={18} className="mr-2" />
						Approvals
					</Button>
					<Button variant="outline" onClick={() => navigate(`${basePath}/schedules`)}>
						<Icon icon="solar:calendar-bold-duotone" size={18} className="mr-2" />
						Schedules
					</Button>
					<Button onClick={() => navigate(`${basePath}/create`)}>
						<Icon icon="solar:document-add-bold-duotone" size={18} className="mr-2" />
						New Contract
					</Button>
				</div>
			</div>

			<div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
				<Card>
					<CardContent className="pt-6">
						<div className="text-2xl font-bold">{isLoading ? "..." : summary.total}</div>
						<Text variant="body2" className="text-muted-foreground">
							All contracts
						</Text>
					</CardContent>
				</Card>
				<Card>
					<CardContent className="pt-6">
						<div className="text-2xl font-bold text-green-600">{isLoading ? "..." : summary.activeCount}</div>
						<Text variant="body2" className="text-muted-foreground">
							Active
						</Text>
					</CardContent>
				</Card>
				<Card>
					<CardContent className="pt-6">
						<div className="text-2xl font-bold text-blue-600">{isLoading ? "..." : summary.fromProposals}</div>
						<Text variant="body2" className="text-muted-foreground">
							From won proposals
						</Text>
					</CardContent>
				</Card>
				<Card>
					<CardContent className="pt-6">
						<div className="text-2xl font-bold text-orange-600">{isLoading ? "..." : summary.inReview}</div>
						<Text variant="body2" className="text-muted-foreground">
							In review
						</Text>
					</CardContent>
				</Card>
				<Card>
					<CardContent className="pt-6">
						<div className="text-2xl font-bold text-emerald-600">
							{isLoading ? "..." : `$${summary.totalValue.toLocaleString()}`}
						</div>
						<Text variant="body2" className="text-muted-foreground">
							Active value
						</Text>
					</CardContent>
				</Card>
			</div>

			<Card>
				<CardHeader className="space-y-4">
					<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
						<CardTitle className="flex items-center gap-2">
							<Icon icon="solar:document-bold-duotone" size={20} />
							Contracts
						</CardTitle>
						<div className="relative w-full sm:max-w-xs">
							<Icon
								icon="solar:magnifer-bold-duotone"
								size={18}
								className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
							/>
							<Input
								className="pl-9"
								placeholder="Search contracts, clients, projects..."
								value={searchTerm}
								onChange={(e) => setSearchTerm(e.target.value)}
							/>
						</div>
					</div>
					<Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as ContractTab)}>
						<TabsList className="flex h-auto flex-wrap">
							<TabsTrigger value="all">All</TabsTrigger>
							<TabsTrigger value="from_proposals">Won Proposals</TabsTrigger>
							<TabsTrigger value="draft">Draft</TabsTrigger>
							<TabsTrigger value="in_review">In Review</TabsTrigger>
							<TabsTrigger value="active">Active</TabsTrigger>
						</TabsList>
					</Tabs>
				</CardHeader>
				<CardContent>
					{isLoading ? (
						<div className="flex items-center justify-center py-12">
							<Icon icon="solar:loading-circle-bold-duotone" size={32} className="animate-spin text-primary" />
							<Text className="ml-3">Loading contracts...</Text>
						</div>
					) : filteredContracts.length === 0 ? (
						<div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
							<Icon icon="solar:document-bold-duotone" size={48} className="text-muted-foreground" />
							<Text className="text-muted-foreground">
								{contracts.length === 0
									? "No contracts yet. Won proposals are saved here automatically, or create one manually."
									: "No contracts match your filters."}
							</Text>
							{contracts.length === 0 && (
								<Button onClick={() => navigate(`${basePath}/create`)}>Create Contract</Button>
							)}
						</div>
					) : (
						<div className="overflow-x-auto">
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Contract</TableHead>
										<TableHead>Client</TableHead>
										<TableHead>Project</TableHead>
										<TableHead>Value</TableHead>
										<TableHead>Approval</TableHead>
										<TableHead>Status</TableHead>
										<TableHead className="text-right">Actions</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{filteredContracts.map((contract) => (
										<TableRow key={contract.id || contract.contractId}>
											<TableCell>
												<div>
													<Text className="font-medium">{contract.title}</Text>
													<Text variant="body2" className="text-muted-foreground">
														{contract.contractId}
													</Text>
													{contract.opportunityId && (
														<Badge variant="outline" className="mt-1 text-blue-600">
															Won proposal
														</Badge>
													)}
													{contract.approvalStatus === "approved" && contract.implementationId && (
														<Badge variant="outline" className="mt-1 text-green-700">
															Project management started
														</Badge>
													)}
												</div>
											</TableCell>
											<TableCell>{contract.clientName}</TableCell>
											<TableCell>{contract.projectName || "—"}</TableCell>
											<TableCell>
												{contract.currency} {contract.totalValue?.toLocaleString()}
											</TableCell>
											<TableCell>
												<div className="space-y-1">
													<Badge variant="secondary">{getApprovalStatusLabel(contract.approvalStatus)}</Badge>
													{contract.approvalStatus === "in_review" && (
														<Text variant="body2" className="text-muted-foreground">
															{getStepLabel(contract.currentApprovalStep)}
														</Text>
													)}
												</div>
											</TableCell>
											<TableCell>
												<Badge variant={contract.status === "active" ? "default" : "outline"}>{contract.status}</Badge>
											</TableCell>
											<TableCell className="text-right">
												<Button variant="outline" size="sm" onClick={() => navigate(`${basePath}/${contract.id}`)}>
													<Icon icon="solar:eye-bold-duotone" size={16} className="mr-1" />
													Open
												</Button>
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</div>
					)}
				</CardContent>
			</Card>
		</div>
	);
}
