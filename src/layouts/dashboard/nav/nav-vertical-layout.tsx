import { Icon } from "@/components/icon";
import Logo from "@/components/logo";
import { NavMini, NavVertical } from "@/components/nav";
import type { NavProps } from "@/components/nav/types";
import { useSettingActions, useSettings } from "@/store/settingStore";
import { ThemeLayout } from "@/types/enum";
import { Button } from "@/ui/button";
import { ScrollArea } from "@/ui/scroll-area";
import { cn } from "@/utils";

type Props = {
	data: NavProps["data"];
	className?: string;
};

export function NavVerticalLayout({ data, className }: Props) {
	const settings = useSettings();
	const { themeLayout } = settings;
	const { setSettings } = useSettingActions();

	const navWidth = themeLayout === ThemeLayout.Vertical ? "var(--layout-nav-width)" : "var(--layout-nav-width-mini)";
	const handleToggle = () => {
		setSettings({
			...settings,
			themeLayout: themeLayout === ThemeLayout.Mini ? ThemeLayout.Vertical : ThemeLayout.Mini,
		});
	};
	return (
		<nav
			data-slot="slash-layout-nav"
			className={cn(
				"fixed inset-y-0 left-0 flex-col h-full bg-background/95 backdrop-blur-xl",
				"border-r border-border/50 z-nav transition-[width] duration-300 ease-in-out",
				"hidden md:flex", // Hide on mobile, show on tablet and up
				className,
			)}
			style={{
				width: navWidth,
			}}
		>
			<div
				className={cn(
					"relative flex items-center py-4 px-2 h-[var(--layout-header-height)] border-b border-border/50",
					{
						"justify-center": themeLayout === ThemeLayout.Mini,
					},
				)}
			>
				<div className="flex items-center justify-center">
					<Logo size={44} />
				</div>

				<Button
					variant="ghost"
					size="icon"
					onClick={handleToggle}
					className="h-8 w-8 absolute right-2 hover:bg-accent/50"
				>
					{themeLayout === ThemeLayout.Mini ? (
						<Icon icon="lucide:arrow-right-to-line" size={14} />
					) : (
						<Icon icon="lucide:arrow-left-to-line" size={14} />
					)}
				</Button>
			</div>

			<ScrollArea className={cn("h-[calc(100vh-var(--layout-header-height))] px-2")}>
				{themeLayout === ThemeLayout.Mini ? <NavMini data={data} /> : <NavVertical data={data} />}
			</ScrollArea>
		</nav>
	);
}
