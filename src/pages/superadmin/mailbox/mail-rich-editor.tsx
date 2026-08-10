import { Icon } from "@/components/icon";
import { Button } from "@/ui/button";
import { cn } from "@/utils";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from "react";

export interface MailRichEditorHandle {
	getHtml: () => string;
	focus: () => void;
}

interface MailRichEditorProps {
	value: string;
	onChange: (html: string) => void;
	placeholder?: string;
	className?: string;
}

const TOOLBAR_ITEMS = [
	{ command: "bold", icon: "mdi:format-bold", title: "Bold" },
	{ command: "italic", icon: "mdi:format-italic", title: "Italic" },
	{ command: "underline", icon: "mdi:format-underline", title: "Underline" },
	{ command: "strikeThrough", icon: "mdi:format-strikethrough", title: "Strikethrough" },
] as const;

function isEmptyHtml(html: string) {
	const trimmed = html
		.replace(/<[^>]*>/g, "")
		.replace(/&nbsp;/gi, " ")
		.trim();
	return !trimmed;
}

const MailRichEditor = forwardRef<MailRichEditorHandle, MailRichEditorProps>(function MailRichEditor(
	{ value, onChange, placeholder = "Compose your message...", className },
	ref,
) {
	const editorRef = useRef<HTMLDivElement>(null);
	const syncingRef = useRef(false);
	const lastEmittedRef = useRef(value);

	useImperativeHandle(ref, () => ({
		getHtml: () => editorRef.current?.innerHTML || lastEmittedRef.current || "",
		focus: () => editorRef.current?.focus(),
	}));

	useEffect(() => {
		const el = editorRef.current;
		if (!el || syncingRef.current) return;
		if (el.innerHTML !== value) {
			el.innerHTML = value || "";
			lastEmittedRef.current = value || "";
		}
	}, [value]);

	const emitChange = useCallback(() => {
		const el = editorRef.current;
		if (!el) return;
		const html = el.innerHTML;
		lastEmittedRef.current = html;
		syncingRef.current = true;
		onChange(html);
		requestAnimationFrame(() => {
			syncingRef.current = false;
		});
	}, [onChange]);

	const execCommand = useCallback(
		(command: string, arg?: string) => {
			editorRef.current?.focus();
			document.execCommand(command, false, arg);
			emitChange();
		},
		[emitChange],
	);

	const handleLink = () => {
		const url = window.prompt("Enter URL:");
		if (url) execCommand("createLink", url);
	};

	const showPlaceholder = isEmptyHtml(value);

	return (
		<div className={cn("rounded-lg border bg-background overflow-hidden", className)}>
			<div className="flex flex-wrap items-center gap-0.5 border-b bg-muted/30 px-2 py-1.5">
				{TOOLBAR_ITEMS.map((item) => (
					<Button
						key={item.command}
						type="button"
						variant="ghost"
						size="icon"
						className="h-8 w-8"
						title={item.title}
						onMouseDown={(e) => e.preventDefault()}
						onClick={() => execCommand(item.command)}
					>
						<Icon icon={item.icon} size={16} />
					</Button>
				))}
				<Button
					type="button"
					variant="ghost"
					size="icon"
					className="h-8 w-8"
					title="Bullet list"
					onMouseDown={(e) => e.preventDefault()}
					onClick={() => execCommand("insertUnorderedList")}
				>
					<Icon icon="solar:list-bold-duotone" size={16} />
				</Button>
				<Button
					type="button"
					variant="ghost"
					size="icon"
					className="h-8 w-8"
					title="Numbered list"
					onMouseDown={(e) => e.preventDefault()}
					onClick={() => execCommand("insertOrderedList")}
				>
					<Icon icon="solar:sort-by-alphabet-bold-duotone" size={16} />
				</Button>
				<Button
					type="button"
					variant="ghost"
					size="icon"
					className="h-8 w-8"
					title="Insert link"
					onMouseDown={(e) => e.preventDefault()}
					onClick={handleLink}
				>
					<Icon icon="solar:link-bold-duotone" size={16} />
				</Button>
				<Button
					type="button"
					variant="ghost"
					size="icon"
					className="h-8 w-8"
					title="Clear formatting"
					onMouseDown={(e) => e.preventDefault()}
					onClick={() => execCommand("removeFormat")}
				>
					<Icon icon="solar:eraser-bold-duotone" size={16} />
				</Button>
			</div>

			<div className="relative min-h-[180px] sm:min-h-[220px]">
				{showPlaceholder && (
					<p className="pointer-events-none absolute left-3 top-3 text-sm text-muted-foreground select-none">
						{placeholder}
					</p>
				)}
				<div
					ref={editorRef}
					contentEditable
					role="textbox"
					aria-multiline
					aria-label="Message body"
					className="min-h-[180px] sm:min-h-[220px] max-h-[320px] overflow-y-auto px-3 py-3 text-sm leading-relaxed outline-none focus:ring-0 [&_a]:text-primary [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5"
					onInput={emitChange}
					onBlur={emitChange}
					onKeyUp={emitChange}
					suppressContentEditableWarning
				/>
			</div>
		</div>
	);
});

export default MailRichEditor;
