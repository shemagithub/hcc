export function detectFileTypeFromBase64(base64Data: string): { mimeType: string; extension: string } {
	if (base64Data.startsWith("data:")) {
		const mimeMatch = base64Data.match(/data:([^;]+)/);
		const mimeType = mimeMatch ? mimeMatch[1] : "application/octet-stream";
		const extension = mimeType.split("/")[1]?.split(";")[0] || "bin";
		return { mimeType, extension };
	}

	const base64Start = base64Data.substring(0, 100);
	const binaryString = atob(base64Start);
	const bytes = new Uint8Array(binaryString.length);
	for (let i = 0; i < binaryString.length; i++) {
		bytes[i] = binaryString.charCodeAt(i);
	}

	if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
		return { mimeType: "application/pdf", extension: "pdf" };
	}
	if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
		return { mimeType: "image/png", extension: "png" };
	}
	if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
		return { mimeType: "image/jpeg", extension: "jpg" };
	}
	if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) {
		return { mimeType: "image/gif", extension: "gif" };
	}
	if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
		return { mimeType: "application/zip", extension: "zip" };
	}

	return { mimeType: "application/pdf", extension: "pdf" };
}

export function getFileNameFromDocument(fileData: string, defaultName: string, storedName?: string | null): string {
	if (storedName?.trim()) return storedName.trim();
	if (!fileData) return defaultName;

	if (fileData.startsWith("data:")) {
		const filenameMatch = fileData.match(/filename=([^;]+)/);
		if (filenameMatch) {
			return decodeURIComponent(filenameMatch[1]);
		}
		const { extension } = detectFileTypeFromBase64(fileData);
		return `${defaultName}.${extension}`;
	}

	if (fileData.includes("/")) {
		const fileName = fileData.split("/").pop()?.split("?")[0];
		if (fileName && fileName.length < 200) {
			return fileName;
		}
	}

	if (fileData.length > 100 && !fileData.startsWith("http")) {
		const { extension } = detectFileTypeFromBase64(fileData);
		return `${defaultName}.${extension}`;
	}

	return defaultName;
}

export function prepareDocumentDataUrl(fileData: string): string {
	const { mimeType } = detectFileTypeFromBase64(fileData);
	if (fileData.startsWith("data:")) return fileData;
	if (fileData.startsWith("http")) return fileData;
	return `data:${mimeType};base64,${fileData}`;
}

export async function readFileAsBase64(file: File): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => {
			const base64String = reader.result as string;
			const base64Data = base64String.includes(",") ? base64String.split(",")[1] : base64String;
			resolve(base64Data);
		};
		reader.onerror = () => reject(new Error("Failed to read file"));
		reader.readAsDataURL(file);
	});
}

export function downloadDocumentFile(fileData: string, defaultName: string, storedName?: string | null) {
	if (!fileData) return;

	const { mimeType } = detectFileTypeFromBase64(fileData);
	const fileName = getFileNameFromDocument(fileData, defaultName, storedName);

	if (fileData.startsWith("data:")) {
		const link = document.createElement("a");
		link.href = fileData;
		link.download = fileName;
		document.body.appendChild(link);
		link.click();
		document.body.removeChild(link);
		return;
	}

	const dataUrl = prepareDocumentDataUrl(fileData);
	const link = document.createElement("a");
	link.href = dataUrl;
	link.download = fileName.includes(".") ? fileName : `${fileName}.${mimeType.split("/")[1] || "bin"}`;
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
}

export function buildDocumentViewerUrl(
	viewerId: string,
	fileData: string,
	defaultName: string,
	storedName?: string | null,
) {
	const processedFileData = prepareDocumentDataUrl(fileData);
	const { mimeType } = detectFileTypeFromBase64(processedFileData);
	const fileName = getFileNameFromDocument(processedFileData, defaultName, storedName);

	const encodedUrl = encodeURIComponent(processedFileData);
	const encodedName = encodeURIComponent(fileName);
	const encodedType = encodeURIComponent(mimeType);

	return `/projects/opportunities/document-viewer/${encodeURIComponent(viewerId)}?url=${encodedUrl}&name=${encodedName}&type=${encodedType}`;
}
