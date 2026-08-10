import { Icon } from "@/components/icon";
import { Button } from "@/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/ui/command";
import { Input } from "@/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/ui/popover";
import { cn } from "@/utils";
import { useEffect, useRef, useState } from "react";
import {
	DEFAULT_PHONE_COUNTRY_CODE,
	formatInternationalPhone,
	getPhoneCountry,
	parsePhoneValue,
	PHONE_COUNTRIES,
	type PhoneCountry,
} from "./phone-countries";

export interface PhoneInputProps {
	value?: string;
	onChange: (value: string) => void;
	id?: string;
	name?: string;
	disabled?: boolean;
	required?: boolean;
	placeholder?: string;
	className?: string;
	defaultCountryCode?: string;
	onCountryChange?: (countryCode: string) => void;
}

export default function PhoneInput({
	value = "",
	onChange,
	id,
	name,
	disabled = false,
	required = false,
	placeholder = "Phone number",
	className,
	defaultCountryCode = DEFAULT_PHONE_COUNTRY_CODE,
	onCountryChange,
}: PhoneInputProps) {
	const [open, setOpen] = useState(false);
	const [countryCode, setCountryCode] = useState(() => parsePhoneValue(value, defaultCountryCode).countryCode);
	const [nationalNumber, setNationalNumber] = useState(() => parsePhoneValue(value, defaultCountryCode).nationalNumber);
	const lastEmittedRef = useRef(value);

	useEffect(() => {
		if ((value || "") === (lastEmittedRef.current || "")) return;
		lastEmittedRef.current = value || "";

		if (!value?.trim()) {
			setNationalNumber("");
			return;
		}

		const next = parsePhoneValue(value, defaultCountryCode);
		setCountryCode(next.countryCode);
		setNationalNumber(next.nationalNumber);
	}, [value, defaultCountryCode]);

	const country = getPhoneCountry(countryCode);

	const emit = (nextCountry: PhoneCountry, nextNational: string) => {
		const formatted = formatInternationalPhone(nextCountry.dial, nextNational);
		lastEmittedRef.current = formatted;
		onChange(formatted);
	};

	const handleCountrySelect = (next: PhoneCountry) => {
		setCountryCode(next.code);
		setOpen(false);
		onCountryChange?.(next.code);
		emit(next, nationalNumber);
	};

	const handleNationalChange = (raw: string) => {
		const digits = raw.replace(/\D/g, "");
		setNationalNumber(digits);
		emit(country, digits);
	};

	return (
		<div className={cn("flex w-full items-stretch gap-2", className)}>
			<Popover open={open} onOpenChange={setOpen}>
				<PopoverTrigger asChild>
					<Button
						type="button"
						variant="outline"
						disabled={disabled}
						aria-label="Select country calling code"
						className="h-10 shrink-0 gap-1.5 border-input bg-muted px-2.5 font-normal text-foreground hover:bg-muted/80 hover:text-foreground"
					>
						<span className="text-base leading-none" aria-hidden>
							{country.flag}
						</span>
						<span className="text-sm font-medium tabular-nums">+{country.dial}</span>
						<span className="rounded bg-black/10 px-1 py-0.5 text-[10px] font-semibold uppercase tracking-wide opacity-90 dark:bg-white/10">
							{country.code}
						</span>
						<Icon icon="solar:alt-arrow-down-bold-duotone" size={14} className="opacity-70" />
					</Button>
				</PopoverTrigger>
				<PopoverContent className="w-[min(100vw-2rem,340px)] p-0" align="start">
					<Command>
						<CommandInput placeholder="Search country or code..." />
						<CommandList>
							<CommandEmpty>No country found.</CommandEmpty>
							<CommandGroup>
								{PHONE_COUNTRIES.map((item) => (
									<CommandItem
										key={item.code}
										value={`${item.name} ${item.code} +${item.dial}`}
										onSelect={() => handleCountrySelect(item)}
										className="gap-2"
									>
										<span className="text-base leading-none shrink-0" aria-hidden>
											{item.flag}
										</span>
										<span className="min-w-0 flex-1 truncate">{item.name}</span>
										<span className="text-xs text-muted-foreground tabular-nums shrink-0">+{item.dial}</span>
										<Icon
											icon="solar:check-circle-bold"
											size={16}
											className={cn("shrink-0 text-primary", item.code === country.code ? "opacity-100" : "opacity-0")}
										/>
									</CommandItem>
								))}
							</CommandGroup>
						</CommandList>
					</Command>
				</PopoverContent>
			</Popover>

			<Input
				id={id}
				name={name}
				type="tel"
				inputMode="tel"
				autoComplete="tel-national"
				disabled={disabled}
				required={required}
				placeholder={placeholder}
				value={nationalNumber}
				onChange={(event) => handleNationalChange(event.target.value)}
				className="h-10 min-w-0 flex-1 text-foreground"
			/>
		</div>
	);
}

export {
	DEFAULT_PHONE_COUNTRY_CODE,
	formatInternationalPhone,
	parsePhoneValue,
	PHONE_COUNTRIES,
	getPhoneCountry,
} from "./phone-countries";
