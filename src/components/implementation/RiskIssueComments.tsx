import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/icon";
import { Button } from "@/ui/button";
import { Textarea } from "@/ui/textarea";
import { Text } from "@/ui/typography";
import { toast } from "sonner";
import riskService, { type RiskIssueComment } from "@/api/services/riskService";

interface RiskIssueCommentsProps {
	itemType: "risk" | "issue";
	itemId: number;
	projectId?: number | null;
	canComment?: boolean;
}

export default function RiskIssueComments({ itemType, itemId, projectId, canComment = true }: RiskIssueCommentsProps) {
	const [comments, setComments] = useState<RiskIssueComment[]>([]);
	const [draft, setDraft] = useState("");
	const [isLoading, setIsLoading] = useState(true);
	const [isSubmitting, setIsSubmitting] = useState(false);

	const loadComments = useCallback(async () => {
		try {
			setIsLoading(true);
			const response = await riskService.getRegisterComments(itemType, itemId);
			if (response.success) {
				setComments(response.data || []);
			}
		} catch (error) {
			console.error("Error loading risk/issue comments:", error);
		} finally {
			setIsLoading(false);
		}
	}, [itemType, itemId]);

	useEffect(() => {
		void loadComments();
	}, [loadComments]);

	const handleSubmit = async () => {
		const text = draft.trim();
		if (!text) {
			toast.error("Please enter a comment");
			return;
		}

		try {
			setIsSubmitting(true);
			const response = await riskService.createRegisterComment({
				itemType,
				itemId,
				projectId: projectId || undefined,
				comment: text,
			});
			if (response.success && response.data) {
				setComments((prev) => [...prev, response.data!]);
				setDraft("");
				toast.success("Comment added");
			}
		} catch (error: unknown) {
			const message = error instanceof Error ? error.message : "Failed to add comment";
			toast.error(message);
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<div className="mt-4 rounded-lg border bg-background/80 p-3">
			<Text className="mb-2 text-sm font-semibold">Comments</Text>

			{isLoading ? (
				<Text variant="body2" className="text-muted-foreground">
					Loading comments...
				</Text>
			) : comments.length === 0 ? (
				<Text variant="body2" className="mb-3 text-muted-foreground">
					No comments yet.
				</Text>
			) : (
				<div className="mb-3 max-h-48 space-y-2 overflow-y-auto">
					{comments.map((entry) => (
						<div key={entry.id} className="rounded-md border bg-muted/30 px-3 py-2">
							<div className="flex items-center justify-between gap-2">
								<Text className="text-xs font-medium">{entry.staffName || "Team member"}</Text>
								<Text variant="body2" className="text-xs text-muted-foreground">
									{entry.createdAt ? new Date(entry.createdAt).toLocaleString() : ""}
								</Text>
							</div>
							<Text variant="body2" className="mt-1 whitespace-pre-wrap">
								{entry.comment}
							</Text>
						</div>
					))}
				</div>
			)}

			{canComment && (
				<div className="space-y-2">
					<Textarea
						value={draft}
						onChange={(e) => setDraft(e.target.value)}
						placeholder={
							canComment ? "Add your evaluation comment or feedback..." : "Comments are read-only for your role"
						}
						rows={2}
						className="text-sm"
					/>
					<Button size="sm" onClick={() => void handleSubmit()} disabled={isSubmitting || !draft.trim()}>
						{isSubmitting ? (
							<Icon icon="solar:loading-circle-bold-duotone" size={16} className="mr-1 animate-spin" />
						) : (
							<Icon icon="solar:chat-round-dots-bold-duotone" size={16} className="mr-1" />
						)}
						Post Comment
					</Button>
				</div>
			)}
		</div>
	);
}
