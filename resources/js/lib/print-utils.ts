import { toast } from "sonner";

let activePrintIframe: HTMLIFrameElement | null = null;
let activeBlobUrl: string | null = null;

function cleanupPreviousPrint() {
    if (activePrintIframe && document.body.contains(activePrintIframe)) {
        document.body.removeChild(activePrintIframe);
    }
    activePrintIframe = null;

    if (activeBlobUrl) {
        URL.revokeObjectURL(activeBlobUrl);
        activeBlobUrl = null;
    }
}

/**
 * Fetches a same-origin PDF as a Blob, loads it into an off-screen iframe, and
 * opens the browser's native Print Dialog directly over the current page without
 * opening a new tab.
 */
export async function printPdfDirect(url: string, loadingMessage = "Preparing print..."): Promise<void> {
    cleanupPreviousPrint();

    const toastId = toast.loading(loadingMessage);

    try {
        const response = await fetch(url, {
            credentials: "same-origin",
            headers: {
                Accept: "application/pdf",
            },
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const contentType = response.headers.get("content-type") || "";
        if (!contentType.includes("pdf")) {
            throw new Error(`Unexpected content-type: ${contentType}`);
        }

        const blob = await response.blob();
        const blobUrl = URL.createObjectURL(blob);
        activeBlobUrl = blobUrl;

        const iframe = document.createElement("iframe");
        iframe.style.position = "fixed";
        iframe.style.left = "-9999px";
        iframe.style.top = "0";
        iframe.style.width = "800px";
        iframe.style.height = "600px";
        iframe.style.border = "none";
        iframe.setAttribute("aria-hidden", "true");
        // Set src BEFORE appending to DOM so about:blank never fires onload
        iframe.src = blobUrl;

        activePrintIframe = iframe;
        document.body.appendChild(iframe);

        iframe.onload = () => {
            toast.dismiss(toastId);
            // Give the browser's built-in PDF viewer a brief tick to initialize
            window.setTimeout(() => {
                try {
                    iframe.contentWindow?.focus();
                    iframe.contentWindow?.print();
                } catch {
                    window.open(url, "_blank");
                }
            }, 150);
        };

        iframe.onerror = () => {
            toast.dismiss(toastId);
            window.open(url, "_blank");
        };
    } catch (error) {
        toast.dismiss(toastId);
        console.error("Direct print failed, falling back to new tab:", error);
        window.open(url, "_blank");
    }
}
