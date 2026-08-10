import { useState } from "react";
import { Icon } from "@/components/icon";
import Logo from "@/components/logo";
import { NavVertical } from "@/components/nav";
import type { NavProps } from "@/components/nav/types";
import { useSwipeGesture } from "@/hooks";
import { Button } from "@/ui/button";
import { ScrollArea } from "@/ui/scroll-area";
import { Sheet, SheetContent, SheetTrigger } from "@/ui/sheet";
import { cn } from "@/utils";

interface MobileNavDrawerProps extends NavProps {
	className?: string;
}

export function MobileNavDrawer({ data, className }: MobileNavDrawerProps) {
	const [isOpen, setIsOpen] = useState(false);

	const swipeRef = useSwipeGesture({
		onSwipeLeft: () => setIsOpen(false),
		onSwipeRight: () => setIsOpen(true),
		threshold: 100,
	});

	return (
		<div ref={swipeRef} className={cn("md:hidden", className)}>
			<Sheet open={isOpen} onOpenChange={setIsOpen}>
				<SheetTrigger asChild>
					<Button variant="ghost" size="icon" className="hover:bg-accent/50">
						<Icon icon="local:ic-menu" size={24} />
					</Button>
				</SheetTrigger>
				<SheetContent
					side="left"
					className={cn(
						"[&>button]:hidden px-0 w-[280px] sm:w-[320px]",
						"bg-background/95 backdrop-blur-xl",
						"border-r border-border/50",
					)}
				>
					<div className="flex gap-2 px-4 py-3 h-[var(--layout-header-height)] items-center border-b border-border/50">
						<Logo size={44} />
					</div>
					<ScrollArea className="h-[calc(100vh-var(--layout-header-height))] px-2">
						<NavVertical data={data} />
					</ScrollArea>
				</SheetContent>
			</Sheet>
		</div>
	);
}
