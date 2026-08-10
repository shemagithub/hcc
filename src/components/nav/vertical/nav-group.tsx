import { useToggle } from "react-use";
import { Icon } from "@/components/icon";
import useLocale from "@/locales/use-locale";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/ui/collapsible";
import { cn } from "@/utils";
import type { NavGroupProps } from "../types";
import { translateNavLabel } from "../translate-nav-label";
import { NavList } from "./nav-list";

export function NavGroup({ name, items }: NavGroupProps) {
	const [open, toggleOpen] = useToggle(true);

	return (
		<Collapsible open={open}>
			<CollapsibleTrigger asChild>
				<Group name={name} open={open} onClick={toggleOpen} />
			</CollapsibleTrigger>
			<CollapsibleContent>
				<ul className="flex w-full flex-col gap-1">
					{items.map((item, index) => (
						<NavList key={item.title || index} data={item} depth={1} />
					))}
				</ul>
			</CollapsibleContent>
		</Collapsible>
	);
}

function Group({ name, open, onClick }: { name?: string; open: boolean; onClick: (nextValue: boolean) => void }) {
	const { t } = useLocale();
	return (
		name && (
			<button
				type="button"
				className={cn(
					"group w-full inline-flex items-center justify-start relative gap-2 cursor-pointer pt-3 sm:pt-4 pr-2 sm:pr-3 pb-2 pl-2 sm:pl-3 transition-all duration-300 ease-in-out",
					"hover:pl-3 sm:hover:pl-4 hover:bg-accent/50 rounded-md mx-1 sm:mx-2",
				)}
				onClick={() => onClick(!open)}
			>
				<Icon
					icon="eva:arrow-ios-forward-fill"
					className={cn(
						"absolute left-[-2px] h-4 w-4 inline-flex shrink-0 transition-all duration-300 ease-in-out text-muted-foreground",
						"opacity-60 group-hover:opacity-100",
						{
							"rotate-90 opacity-100": open,
						},
					)}
				/>

				<span
					className={cn(
						"text-[10px] sm:text-xs font-semibold uppercase tracking-wide transition-all duration-300 ease-in-out text-muted-foreground",
						"group-hover:text-foreground truncate",
					)}
				>
					{translateNavLabel(t, name)}
				</span>
			</button>
		)
	);
}
