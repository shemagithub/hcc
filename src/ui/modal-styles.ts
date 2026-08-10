import { cn } from "@/utils";

/** Shared dark modal shell — matches native confirm aesthetic */
export const modalOverlayClass =
	"fixed inset-0 z-50 bg-black/60 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0";

/**
 * Dark modal surface. Outline buttons use theme `bg-background` (often white)
 * while the modal forces `text-white`, which hides labels. Override those controls.
 */
export const modalContentClass = cn(
	"fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-2xl border border-white/10 bg-[#2c2c2c] p-6 text-white shadow-2xl duration-200 sm:max-w-lg",
	"data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
	// Outline / cancel-style buttons (white-on-white → dark chip + white text)
	"[&_button.bg-background]:!bg-[#3a3a3a] [&_button.bg-background]:!text-white [&_button.bg-background]:!border-white/20",
	"[&_button.bg-background:hover]:!bg-[#4a4a4a] [&_button.bg-background:hover]:!text-white",
	// Inputs
	"[&_[data-slot=input]]:!bg-[#3a3a3a] [&_[data-slot=input]]:!text-white [&_[data-slot=input]]:!border-white/20",
	"[&_[data-slot=input]]:placeholder:!text-white/45",
	// Selects
	"[&_[data-slot=select-trigger]]:!bg-[#3a3a3a] [&_[data-slot=select-trigger]]:!text-white [&_[data-slot=select-trigger]]:!border-white/20",
	"[&_[data-slot=select-trigger]_svg]:!text-white/70",
	// Labels / muted hints
	"[&_label]:!text-white/90",
	"[&_.text-muted-foreground]:!text-white/65",
);

export const modalTitleClass = "text-base font-semibold leading-snug text-white";

export const modalDescriptionClass = "text-sm leading-relaxed text-white/85";

export const modalFooterClass = "flex flex-row justify-end gap-3";

export const modalCloseButtonClass =
	"absolute top-4 right-4 rounded-sm text-white/70 opacity-80 transition-opacity hover:text-white hover:opacity-100 focus:outline-hidden focus:ring-2 focus:ring-white/30 disabled:pointer-events-none";
