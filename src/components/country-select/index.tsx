import { Icon } from "@/components/icon";
import { Button } from "@/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/ui/popover";
import { cn } from "@/utils";
import { useMemo, useState } from "react";
import { COUNTRIES, getCountryByName, getCountryFlag, type Country } from "./countries";

export interface CountrySelectProps {
	value?: string;
	onValueChange: (value: string) => void;
	placeholder?: string;
	disabled?: boolean;
	id?: string;
	className?: string;
}

function CountryOption({ country }: { country: Country }) {
	return (
		<span className="flex items-center gap-2 min-w-0">
			<span className="text-base leading-none shrink-0" aria-hidden>
				{getCountryFlag(country.code)}
			</span>
			<span className="truncate">{country.name}</span>
			<span className="ml-auto text-xs text-muted-foreground shrink-0">{country.code}</span>
		</span>
	);
}

export default function CountrySelect({
	value = "",
	onValueChange,
	placeholder = "Select country",
	disabled = false,
	id,
	className,
}: CountrySelectProps) {
	const [open, setOpen] = useState(false);
	const selectedCountry = useMemo(() => getCountryByName(value), [value]);

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<Button
					id={id}
					type="button"
					variant="outline"
					role="combobox"
					aria-expanded={open}
					disabled={disabled}
					className={cn(
						"w-full justify-between font-normal h-10 px-3 bg-muted text-foreground hover:bg-muted/80 hover:text-foreground",
						!value && "text-muted-foreground",
						className,
					)}
				>
					<span className="flex items-center gap-2 min-w-0 truncate">
						{selectedCountry ? (
							<>
								<span className="text-base leading-none shrink-0">{getCountryFlag(selectedCountry.code)}</span>
								<span className="truncate">{selectedCountry.name}</span>
							</>
						) : value ? (
							<>
								<span className="text-base leading-none shrink-0">{getCountryFlag(value)}</span>
								<span className="truncate">{value}</span>
							</>
						) : (
							placeholder
						)}
					</span>
					<Icon icon="solar:alt-arrow-down-bold-duotone" size={16} className="shrink-0 opacity-60" />
				</Button>
			</PopoverTrigger>
			<PopoverContent className="w-[min(100vw-2rem,380px)] p-0" align="start">
				<Command>
					<CommandInput placeholder="Search country..." />
					<CommandList>
						<CommandEmpty>No country found.</CommandEmpty>
						<CommandGroup>
							{COUNTRIES.map((country) => (
								<CommandItem
									key={country.code}
									value={`${country.name} ${country.code}`}
									onSelect={() => {
										onValueChange(country.name);
										setOpen(false);
									}}
								>
									<Icon
										icon="solar:check-circle-bold"
										size={16}
										className={cn("shrink-0 text-primary", value === country.name ? "opacity-100" : "opacity-0")}
									/>
									<CountryOption country={country} />
								</CommandItem>
							))}
						</CommandGroup>
					</CommandList>
				</Command>
			</PopoverContent>
		</Popover>
	);
}

export interface CountryDisplayProps {
	value?: string | null;
	className?: string;
	showCode?: boolean;
}

export function CountryDisplay({ value, className, showCode = false }: CountryDisplayProps) {
	if (!value) {
		return <span className={cn("text-muted-foreground", className)}>-</span>;
	}

	const country = getCountryByName(value);

	return (
		<span className={cn("inline-flex items-center gap-1.5 min-w-0", className)}>
			<span className="text-base leading-none shrink-0" aria-hidden>
				{getCountryFlag(country?.code ?? value)}
			</span>
			<span className="truncate">{country?.name ?? value}</span>
			{showCode && country && <span className="text-xs text-muted-foreground shrink-0">({country.code})</span>}
		</span>
	);
}

export { COUNTRIES, getCountryByName, getCountryFlag } from "./countries";
