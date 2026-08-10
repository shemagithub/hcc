import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { Icon } from "@/components/icon";
import contractService, { type Contract } from "@/api/services/contractService";
import { ContractApprovalTimeline } from "@/components/contracts/approval-timeline";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/ui/tabs";
import { Text } from "@/ui/typography";
import { getApprovalStatusLabel, getStepLabel } from "@/utils/contract-approval";
import { useContractBasePath } from "@/hooks/use-contract-base-path";
import { toast } from "sonner";

export default function ContractApprovalsPage() {
	const navigate = useNavigate();
	const basePath = useContractBasePath();
	const [activeTab, setActiveTab] = useState("all");
	const [contracts, setContracts] = useState<Contract[]>([]);
	const [stats, setStats] = useState({
		total: 0,
		pending: 0,
		approved: 0,
		rejected: 0,
		awaitingMyAction: 0,
	});
	const [isLoading, setIsLoading] = useState(true);
	const [actionId, setActionId] = useState<number | null>(null);

	const loadApprovals = async () => {
		try {
			setIsLoading(true);
			const response = await contractService.getContractApprovals({
				status: activeTab === "all" ? undefined : activeTab,
			});
			setContracts(response.data);
			setStats(response.stats);
		} catch (error: any) {
			console.error("Error loading contract approvals:", error);
			toast.error(error.message || "Failed to load contract approvals");
			setContracts([]);
		} finally {
			setIsLoading(false);
		}
	};

	useEffect(() => {
		void loadApprovals();
	}, [activeTab]);

	const filteredContracts = useMemo(() => {
		if (activeTab === "mine") {
			return contracts.filter((contract) => contract.permissions?.canApprove);
		}
		return contracts;
	}, [contracts, activeTab]);

	const handleApprove = async (contract: Contract) => {
		if (!contract.id) return;
		setActionId(contract.id);
		try {
			await contractService.approveContractStep(contract.id);
			toast.success("Contract step approved");
			await loadApprovals();
		} catch (error: any) {
			toast.error(error.message || "Failed to approve contract");
		} finally {
			setActionId(null);
		}
	};

	const handleApproveAll = async (contract: Contract) => {
		if (!contract.id) return;
		setActionId(contract.id);
		try {
			await contractService.approveAllContractSteps(contract.id);
			toast.success("Contract approved through all workflow steps");
			await loadApprovals();
		} catch (error: any) {
			toast.error(error.message || "Failed to approve all steps");
		} finally {
			setActionId(null);
		}
	};

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Contract Approvals</h1>
					<Text className="mt-1 text-gray-600">
						Review contracts through Project Manager, Finance, and Director steps. SuperAdmin can approve any step or
						the full workflow.
					</Text>
				</div>
				<Button variant="outline" onClick={() => navigate(basePath)}>
					<Icon icon="solar:arrow-left-bold-duotone" size={16} className="mr-2" />
					All Contracts
				</Button>
			</div>

			<div className="grid grid-cols-1 gap-4 md:grid-cols-5">
				<Card>
					<CardContent className="pt-6">
						<div className="text-2xl font-bold">{stats.total}</div>
						<Text variant="body2" className="text-muted-foreground">
							Total
						</Text>
					</CardContent>
				</Card>
				<Card>
					<CardContent className="pt-6">
						<div className="text-2xl font-bold text-orange-600">{stats.pending}</div>
						<Text variant="body2" className="text-muted-foreground">
							In review
						</Text>
					</CardContent>
				</Card>
				<Card>
					<CardContent className="pt-6">
						<div className="text-2xl font-bold text-green-600">{stats.approved}</div>
						<Text variant="body2" className="text-muted-foreground">
							Approved
						</Text>
					</CardContent>
				</Card>
				<Card>
					<CardContent className="pt-6">
						<div className="text-2xl font-bold text-red-600">{stats.rejected}</div>
						<Text variant="body2" className="text-muted-foreground">
							Rejected
						</Text>
					</CardContent>
				</Card>
				<Card>
					<CardContent className="pt-6">
						<div className="text-2xl font-bold text-blue-600">{stats.awaitingMyAction}</div>
						<Text variant="body2" className="text-muted-foreground">
							Awaiting my action
						</Text>
					</CardContent>
				</Card>
			</div>

			<Tabs value={activeTab} onValueChange={setActiveTab}>
				<TabsList>
					<TabsTrigger value="all">All</TabsTrigger>
					<TabsTrigger value="mine">Awaiting Me</TabsTrigger>
					<TabsTrigger value="in_review">In Review</TabsTrigger>
					<TabsTrigger value="approved">Approved</TabsTrigger>
					<TabsTrigger value="rejected">Rejected</TabsTrigger>
				</TabsList>

				<TabsContent value={activeTab} className="mt-4">
					<Card>
						<CardHeader>
							<CardTitle>Approval Queue</CardTitle>
						</CardHeader>
						<CardContent>
							{isLoading ? (
								<Text>Loading approvals...</Text>
							) : filteredContracts.length === 0 ? (
								<Text className="text-muted-foreground">No contracts in this queue</Text>
							) : (
								<Table>
									<TableHeader>
										<TableRow>
											<TableHead>Contract</TableHead>
											<TableHead>Project</TableHead>
											<TableHead>Client</TableHead>
											<TableHead>Status</TableHead>
											<TableHead>Current Step</TableHead>
											<TableHead className="text-right">Actions</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{filteredContracts.map((contract) => (
											<TableRow key={contract.id}>
												<TableCell>
													<div>
														<Text className="font-medium">{contract.title}</Text>
														<Text variant="body2" className="text-muted-foreground">
															{contract.contractId}
														</Text>
													</div>
												</TableCell>
												<TableCell>{contract.projectName || "—"}</TableCell>
												<TableCell>{contract.clientName}</TableCell>
												<TableCell>
													<Badge variant="secondary">{getApprovalStatusLabel(contract.approvalStatus)}</Badge>
												</TableCell>
												<TableCell>{getStepLabel(contract.currentApprovalStep)}</TableCell>
												<TableCell className="text-right">
													<div className="flex justify-end gap-2">
														<Button variant="outline" size="sm" onClick={() => navigate(`${basePath}/${contract.id}`)}>
															Review
														</Button>
														{contract.permissions?.canApproveAll && (
															<Button
																size="sm"
																variant="secondary"
																disabled={actionId === contract.id}
																onClick={() => void handleApproveAll(contract)}
															>
																Approve All
															</Button>
														)}
														{contract.permissions?.canApprove && (
															<Button
																size="sm"
																disabled={actionId === contract.id}
																onClick={() => void handleApprove(contract)}
															>
																Approve
															</Button>
														)}
													</div>
												</TableCell>
											</TableRow>
										))}
									</TableBody>
								</Table>
							)}
						</CardContent>
					</Card>
				</TabsContent>
			</Tabs>

			{filteredContracts[0] && (
				<Card>
					<CardHeader>
						<CardTitle>Approval workflow</CardTitle>
					</CardHeader>
					<CardContent>
						<ContractApprovalTimeline contract={filteredContracts[0]} />
					</CardContent>
				</Card>
			)}
		</div>
	);
}
