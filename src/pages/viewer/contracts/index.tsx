import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Input } from "@/ui/input";
import { Text } from "@/ui/typography";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { toast } from "sonner";
import contractService, { type Contract } from "@/api/services/contractService";
import projectTeamService from "@/api/services/projectTeamService";
import { getApprovalStatusLabel } from "@/utils/contract-approval";
import { portalPath, usePortalBasePath } from "@/hooks/use-portal-base-path";

function formatCurrency(amount: number, currency = "USD") {
	return new Intl.NumberFormat("en-US", {
		style: "currency",
		currency,
		minimumFractionDigits: 0,
	}).format(amount);
}

export default function ViewerContractsPage() {
	const navigate = useNavigate();
	const portalBase = usePortalBasePath();
	const [contracts, setContracts] = useState<Contract[]>([]);
	const [projectIds, setProjectIds] = useState<Set<number>>(new Set());
	const [isLoading, setIsLoading] = useState(true);
	const [searchTerm, setSearchTerm] = useState("");

	const loadData = useCallback(async () => {
		try {
			setIsLoading(true);
			const workspace = await projectTeamService.getWorkspace();
			const ids = new Set<number>();
			(workspace.data?.projects || []).forEach((project) => {
				const id = project.dbId || project.id;
				if (id) ids.add(Number(id));
			});
			setProjectIds(ids);

			if (ids.size === 0) {
				setContracts([]);
				return;
			}

			const results = await Promise.all(
				[...ids].map((projectId) => contractService.getContracts({ projectId }).catch(() => [] as Contract[])),
			);
			const merged = new Map<number | string, Contract>();
			results.flat().forEach((contract) => {
				const key = contract.id || contract.contractId;
				if (key) merged.set(key, contract);
			});
			setContracts([...merged.values()]);
		} catch (error) {
			console.error("Error loading viewer contracts:", error);
			toast.error("Failed to load contracts for your projects");
			setContracts([]);
		} finally {
			setIsLoading(false);
		}
	}, []);

	useEffect(() => {
		void loadData();
	}, [loadData]);

	const filteredContracts = useMemo(() => {
		if (!searchTerm.trim()) return contracts;
		const q = searchTerm.toLowerCase();
		return contracts.filter(
			(c) =>
				c.title?.toLowerCase().includes(q) ||
				c.clientName?.toLowerCase().includes(q) ||
				c.contractId?.toLowerCase().includes(q) ||
				c.projectName?.toLowerCase().includes(q),
		);
	}, [contracts, searchTerm]);

	return (
		<div className="space-y-6">
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Project Contracts</h1>
					<Text className="mt-1 text-gray-600">View-only access to contracts linked to your assigned projects</Text>
				</div>
				<Badge variant="secondary" className="w-fit bg-amber-100 text-amber-900">
					<Icon icon="solar:eye-bold-duotone" size={16} className="mr-1" />
					Read Only
				</Badge>
			</div>

			<Card>
				<CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
					<CardTitle>
						{filteredContracts.length} contract{filteredContracts.length === 1 ? "" : "s"}
						{projectIds.size > 0 && (
							<span className="ml-2 text-sm font-normal text-muted-foreground">
								across {projectIds.size} project{projectIds.size === 1 ? "" : "s"}
							</span>
						)}
					</CardTitle>
					<Input
						placeholder="Search contracts..."
						value={searchTerm}
						onChange={(e) => setSearchTerm(e.target.value)}
						className="max-w-xs"
					/>
				</CardHeader>
				<CardContent>
					{isLoading ? (
						<div className="py-12 text-center text-muted-foreground">Loading contracts...</div>
					) : filteredContracts.length === 0 ? (
						<div className="py-12 text-center text-muted-foreground">
							No contracts found for your assigned projects.
						</div>
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Contract</TableHead>
									<TableHead>Project</TableHead>
									<TableHead>Client</TableHead>
									<TableHead>Value</TableHead>
									<TableHead>Status</TableHead>
									<TableHead className="text-right">Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{filteredContracts.map((contract) => (
									<TableRow key={contract.id || contract.contractId}>
										<TableCell>
											<div className="font-medium">{contract.title}</div>
											<div className="text-xs text-muted-foreground">{contract.contractId}</div>
										</TableCell>
										<TableCell>{contract.projectName || "—"}</TableCell>
										<TableCell>{contract.clientName}</TableCell>
										<TableCell>{formatCurrency(contract.totalValue || 0, contract.currency)}</TableCell>
										<TableCell>
											<div className="flex flex-wrap gap-1">
												<Badge variant="outline">{contract.status}</Badge>
												{contract.approvalStatus && (
													<Badge variant="secondary">{getApprovalStatusLabel(contract.approvalStatus)}</Badge>
												)}
											</div>
										</TableCell>
										<TableCell className="text-right">
											<Button
												size="sm"
												variant="outline"
												onClick={() =>
													navigate(portalPath(portalBase, `/contracts/${contract.id || contract.contractId}`))
												}
											>
												View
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
