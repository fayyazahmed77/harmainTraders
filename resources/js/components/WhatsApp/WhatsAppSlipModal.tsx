import React, { useEffect, useState } from "react";
import axios from "axios";
import {
    Dialog,
    DialogContent,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    MessageCircle,
    Download,
    Copy,
    Check,
    Loader2,
    Phone,
    FileText,
    Send,
    ExternalLink,
    AlertCircle,
} from "lucide-react";

export type WhatsAppSlipType =
    | "sale"
    | "sales_return"
    | "purchase"
    | "purchase_return"
    | "payment"
    | "supplier_order";

interface PreparedSlip {
    type: WhatsAppSlipType;
    id: number;
    document_no: string;
    document_label: string;
    account_id: number | null;
    party_name: string;
    party_role: string;
    phone_raw: string;
    phone_wa: string | null;
    message: string;
    signed_pdf_url: string;
    download_pdf_url: string;
    view_pdf_url: string;
    filename: string;
}

interface WhatsAppSlipModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    type: WhatsAppSlipType;
    recordId: number | string | null | undefined;
}

function normalizeWhatsAppPhone(input: string): string {
    const digits = (input || "").replace(/\D+/g, "");
    if (!digits) return "";
    if (digits.startsWith("0092") && digits.length === 14) {
        return "92" + digits.slice(4);
    }
    if (digits.startsWith("92") && digits.length === 12) {
        return digits;
    }
    if (digits.startsWith("03") && digits.length === 11) {
        return "92" + digits.slice(1);
    }
    if (digits.startsWith("3") && digits.length === 10) {
        return "92" + digits;
    }
    return digits;
}

export const WhatsAppSlipModal: React.FC<WhatsAppSlipModalProps> = ({
    open,
    onOpenChange,
    type,
    recordId,
}) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [slip, setSlip] = useState<PreparedSlip | null>(null);
    const [phoneInput, setPhoneInput] = useState("");
    const [message, setMessage] = useState("");
    const [saveToAccount, setSaveToAccount] = useState(false);
    const [savingPhone, setSavingPhone] = useState(false);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!open || !recordId) return;

        let cancelled = false;
        setLoading(true);
        setError(null);
        setCopied(false);

        axios
            .get<PreparedSlip>(`/whatsapp-slip/${type}/${recordId}/prepare`)
            .then((res) => {
                if (cancelled) return;
                const data = res.data;
                setSlip(data);
                setPhoneInput(data.phone_raw || "");
                setMessage(data.message || "");
                // Auto-check save if party currently has no mobile saved
                setSaveToAccount(!data.phone_raw && !!data.account_id);
            })
            .catch((err) => {
                if (cancelled) return;
                setError(err?.response?.data?.message || "Failed to load WhatsApp slip details.");
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [open, type, recordId]);

    const normalizedPhone = normalizeWhatsAppPhone(phoneInput);
    const phoneChanged = slip && phoneInput.trim() !== (slip.phone_raw || "").trim();

    const triggerDownloadA4 = () => {
        if (!slip) return;
        const link = document.createElement("a");
        link.href = slip.download_pdf_url;
        link.download = slip.filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const persistPhoneIfNeeded = async () => {
        if (!slip?.account_id || !saveToAccount || !phoneInput.trim() || !phoneChanged) {
            return;
        }
        try {
            setSavingPhone(true);
            await axios.post("/whatsapp-slip/save-phone", {
                account_id: slip.account_id,
                phone: phoneInput.trim(),
            });
            setSlip((prev) => (prev ? { ...prev, phone_raw: phoneInput.trim() } : prev));
        } catch {
            // Non-blocking: still proceed with opening WhatsApp
        } finally {
            setSavingPhone(false);
        }
    };

    const handleSendWhatsApp = async (alsoDownloadPdf: boolean) => {
        if (!slip) return;

        await persistPhoneIfNeeded();

        if (alsoDownloadPdf) {
            triggerDownloadA4();
        }

        const encoded = encodeURIComponent(message);
        const url = normalizedPhone
            ? `https://wa.me/${normalizedPhone}?text=${encoded}`
            : `https://wa.me/?text=${encoded}`;

        window.open(url, "_blank", "noopener,noreferrer");
    };

    const handleCopyMessage = async () => {
        try {
            await navigator.clipboard.writeText(message);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // Fallback ignored
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="flex flex-col gap-0 p-0 w-[calc(100vw-1.5rem)] max-w-[640px] sm:max-w-[640px] max-h-[90dvh] overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 rounded-2xl shadow-2xl z-[100000] [&_[data-slot=dialog-close]]:text-white [&_[data-slot=dialog-close]]:opacity-90 [&_[data-slot=dialog-close]]:hover:opacity-100 [&_[data-slot=dialog-close]]:top-3.5 [&_[data-slot=dialog-close]]:right-3.5">
                {/* Fixed Header */}
                <div className="shrink-0 bg-gradient-to-r from-[#128C7E] to-[#25D366] px-4 sm:px-6 py-3.5 pr-12 text-white flex items-center gap-3">
                    <div className="h-9 w-9 sm:h-10 sm:w-10 shrink-0 rounded-xl bg-white/20 flex items-center justify-center border border-white/25">
                        <MessageCircle className="h-5 w-5 text-white" />
                    </div>
                    <div className="min-w-0 flex-1">
                        <DialogTitle className="text-sm sm:text-base font-black tracking-tight text-white leading-tight truncate">
                            WhatsApp Easy — A4 Slip
                        </DialogTitle>
                        <DialogDescription className="text-[10px] sm:text-[11px] font-bold text-white/90 uppercase tracking-wider mt-0.5 truncate">
                            {slip ? `${slip.document_label} • ${slip.document_no}` : "Preparing slip details..."}
                        </DialogDescription>
                    </div>
                </div>

                {/* Scrollable Body */}
                <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4 custom-scrollbar">
                    {loading ? (
                        <div className="py-12 flex flex-col items-center justify-center gap-3 text-zinc-500">
                            <Loader2 className="h-7 w-7 animate-spin text-[#128C7E]" />
                            <span className="text-xs font-bold uppercase tracking-wider text-center">
                                Loading A4 Slip &amp; Party Info...
                            </span>
                        </div>
                    ) : error ? (
                        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 flex items-center gap-3 text-xs font-semibold">
                            <AlertCircle className="h-5 w-5 shrink-0" />
                            <span className="break-words min-w-0">{error}</span>
                        </div>
                    ) : slip ? (
                        <>
                            {/* Party + Phone Row */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 bg-zinc-50 dark:bg-zinc-900/60 p-3.5 sm:p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800">
                                <div className="min-w-0 space-y-1">
                                    <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 block">
                                        {slip.party_role}
                                    </span>
                                    <div className="text-sm font-black text-zinc-900 dark:text-zinc-100 uppercase break-words leading-snug">
                                        {slip.party_name}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => window.open(slip.view_pdf_url, "_blank")}
                                        className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#128C7E] hover:underline pt-1"
                                    >
                                        <FileText className="h-3.5 w-3.5 shrink-0" />
                                        <span>Preview A4 Slip</span>
                                        <ExternalLink className="h-3 w-3 shrink-0" />
                                    </button>
                                </div>

                                <div className="min-w-0 space-y-1.5">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1">
                                        <Phone className="h-3 w-3 shrink-0" />
                                        <span>WhatsApp Number</span>
                                    </label>
                                    <Input
                                        value={phoneInput}
                                        onChange={(e) => setPhoneInput(e.target.value)}
                                        placeholder="03XX XXXXXXX"
                                        className="h-9 w-full text-xs font-bold font-mono bg-white dark:bg-zinc-950"
                                    />
                                    {slip.account_id && (!slip.phone_raw || phoneChanged) && (
                                        <label className="flex items-start gap-2 text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 cursor-pointer select-none leading-tight pt-0.5">
                                            <input
                                                type="checkbox"
                                                checked={saveToAccount}
                                                onChange={(e) => setSaveToAccount(e.target.checked)}
                                                className="mt-0.5 shrink-0 rounded border-zinc-300 text-[#128C7E] focus:ring-[#128C7E]"
                                            />
                                            <span className="break-words">Save mobile to {slip.party_role.toLowerCase()} account</span>
                                        </label>
                                    )}
                                    {!normalizedPhone && (
                                        <p className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold leading-snug break-words">
                                            No mobile entered — WhatsApp will let you pick a contact.
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Editable Message Preview */}
                            <div className="min-w-0 space-y-1.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                                        Message Preview (Includes Signed A4 PDF Link)
                                    </span>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={handleCopyMessage}
                                        className="h-7 px-2 text-[10px] font-bold uppercase tracking-wider text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 shrink-0"
                                    >
                                        {copied ? (
                                            <>
                                                <Check className="h-3.5 w-3.5 mr-1 text-emerald-600" />
                                                Copied
                                            </>
                                        ) : (
                                            <>
                                                <Copy className="h-3.5 w-3.5 mr-1" />
                                                Copy Text
                                            </>
                                        )}
                                    </Button>
                                </div>
                                <textarea
                                    value={message}
                                    onChange={(e) => setMessage(e.target.value)}
                                    rows={10}
                                    className="w-full min-w-0 h-48 sm:h-56 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 px-3 py-2.5 font-mono text-[11px] leading-relaxed text-zinc-800 dark:text-zinc-200 overflow-y-auto break-words whitespace-pre-wrap resize-none focus:outline-none focus:ring-2 focus:ring-[#128C7E]/40 focus:border-[#128C7E] custom-scrollbar"
                                />
                            </div>
                        </>
                    ) : null}
                </div>

                {/* Sticky Footer Actions */}
                {!loading && !error && slip && (
                    <div className="shrink-0 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/60 px-4 sm:px-5 py-3.5 space-y-2.5">
                        <Button
                            type="button"
                            disabled={savingPhone}
                            onClick={() => handleSendWhatsApp(true)}
                            className="w-full h-11 bg-[#128C7E] hover:bg-[#075E54] text-white font-black uppercase text-[11px] sm:text-xs tracking-wider rounded-xl shadow-md flex items-center justify-center gap-2 px-3"
                        >
                            <Send className="h-4 w-4 shrink-0" />
                            <span className="truncate">Send on WhatsApp + Download A4 PDF</span>
                        </Button>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <Button
                                type="button"
                                disabled={savingPhone}
                                variant="outline"
                                onClick={() => handleSendWhatsApp(false)}
                                className="w-full h-10 border-emerald-500/40 bg-white dark:bg-zinc-950 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 font-bold uppercase text-[10px] tracking-wider rounded-xl flex items-center justify-center gap-1.5"
                            >
                                <MessageCircle className="h-4 w-4 shrink-0" />
                                <span>WhatsApp Link Only</span>
                            </Button>

                            <Button
                                type="button"
                                variant="outline"
                                onClick={triggerDownloadA4}
                                className="w-full h-10 border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-900 font-bold uppercase text-[10px] tracking-wider rounded-xl flex items-center justify-center gap-1.5"
                            >
                                <Download className="h-4 w-4 shrink-0" />
                                <span>Download A4 PDF</span>
                            </Button>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
};
