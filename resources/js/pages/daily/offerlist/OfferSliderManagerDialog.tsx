import React, { useState, useRef } from "react";
import { router } from "@inertiajs/react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Images,
    Upload,
    Trash2,
    Eye,
    EyeOff,
    ArrowUp,
    ArrowDown,
    X,
    CheckCircle2,
} from "lucide-react";

export interface OfferSliderItem {
    id: number;
    title: string | null;
    image_path: string;
    image_url: string;
    sort_order: number;
    is_active: boolean;
}

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    sliders: OfferSliderItem[];
}

export default function OfferSliderManagerDialog({ open, onOpenChange, sliders }: Props) {
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
    const [previewUrls, setPreviewUrls] = useState<string[]>([]);
    const [title, setTitle] = useState("");
    const [uploading, setUploading] = useState(false);
    const [busyId, setBusyId] = useState<number | null>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;

        previewUrls.forEach((url) => URL.revokeObjectURL(url));
        setSelectedFiles(files);
        setPreviewUrls(files.map((f) => URL.createObjectURL(f)));
    };

    const clearSelected = () => {
        previewUrls.forEach((url) => URL.revokeObjectURL(url));
        setSelectedFiles([]);
        setPreviewUrls([]);
        setTitle("");
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    const handleUpload = (e: React.FormEvent) => {
        e.preventDefault();
        if (selectedFiles.length === 0) return;

        const formData = new FormData();
        selectedFiles.forEach((file) => {
            formData.append("images[]", file);
        });
        if (title.trim()) {
            formData.append("title", title.trim());
        }

        setUploading(true);
        router.post("/offer-list/sliders", formData, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                clearSelected();
            },
            onFinish: () => {
                setUploading(false);
            },
        });
    };

    const handleToggle = (slider: OfferSliderItem) => {
        setBusyId(slider.id);
        router.post(
            `/offer-list/sliders/${slider.id}/toggle`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setBusyId(null),
            }
        );
    };

    const handleDelete = (slider: OfferSliderItem) => {
        if (!confirm("Delete this slider banner?")) return;
        setBusyId(slider.id);
        router.delete(`/offer-list/sliders/${slider.id}`, {
            preserveScroll: true,
            onFinish: () => setBusyId(null),
        });
    };

    const handleMove = (index: number, direction: -1 | 1) => {
        const target = index + direction;
        if (target < 0 || target >= sliders.length) return;
        const reordered = [...sliders];
        const [moved] = reordered.splice(index, 1);
        reordered.splice(target, 0, moved);

        setBusyId(moved.id);
        router.post(
            "/offer-list/sliders/reorder",
            { ids: reordered.map((s) => s.id) },
            {
                preserveScroll: true,
                onFinish: () => setBusyId(null),
            }
        );
    };

    const activeCount = sliders.filter((s) => s.is_active).length;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
                <DialogHeader className="px-6 pt-5 pb-3 border-b border-zinc-200 dark:border-zinc-800 shrink-0">
                    <DialogTitle className="text-lg font-extrabold flex items-center gap-2">
                        <Images className="w-5 h-5 text-orange-600" />
                        <span>Live Offers Banner Slider</span>
                        <span className="ml-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300">
                            {activeCount} Active
                        </span>
                    </DialogTitle>
                    <DialogDescription className="text-xs">
                        Upload wide promotional banner images to display as a responsive full-width slider at the top of{" "}
                        <span className="font-mono text-zinc-700 dark:text-zinc-300">/live-offers</span>.
                    </DialogDescription>
                </DialogHeader>

                <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
                    {/* Upload New Banners Form */}
                    <form
                        onSubmit={handleUpload}
                        className="p-4 rounded-xl border border-dashed border-orange-300 dark:border-orange-900/60 bg-orange-50/40 dark:bg-orange-950/15 space-y-3"
                    >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                                <div className="text-xs font-extrabold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
                                    Upload New Banner Slide(s)
                                </div>
                                <div className="text-[11px] text-zinc-500">
                                    Recommended: 1920 × 450 px wide banner (JPG, PNG, WebP — max 5MB each)
                                </div>
                            </div>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => fileInputRef.current?.click()}
                                className="h-9 text-xs font-bold border-orange-300 text-orange-700 hover:bg-orange-100 dark:border-orange-800 dark:text-orange-300 shrink-0"
                            >
                                <Upload className="w-3.5 h-3.5 mr-1.5" />
                                Choose Image(s)
                            </Button>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/gif"
                                multiple
                                onChange={handleFileChange}
                                className="hidden"
                            />
                        </div>

                        {previewUrls.length > 0 && (
                            <div className="space-y-3 pt-2 border-t border-orange-200/70 dark:border-orange-900/40">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    {previewUrls.map((url, idx) => (
                                        <div
                                            key={idx}
                                            className="relative rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 aspect-[16/5]"
                                        >
                                            <img
                                                src={url}
                                                alt={`Preview ${idx + 1}`}
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                    ))}
                                </div>

                                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                                    <Input
                                        type="text"
                                        value={title}
                                        onChange={(e) => setTitle(e.target.value)}
                                        placeholder="Optional label (for admin reference only)..."
                                        className="h-9 text-xs bg-white dark:bg-zinc-900 flex-1"
                                    />
                                    <div className="flex items-center gap-2 shrink-0">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={clearSelected}
                                            disabled={uploading}
                                            className="h-9 text-xs text-zinc-500"
                                        >
                                            <X className="w-3.5 h-3.5 mr-1" />
                                            Clear
                                        </Button>
                                        <Button
                                            type="submit"
                                            disabled={uploading}
                                            className="h-9 px-4 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold"
                                        >
                                            <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                                            {uploading
                                                ? "Uploading..."
                                                : `Upload ${selectedFiles.length} Banner${selectedFiles.length > 1 ? "s" : ""}`}
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </form>

                    {/* Existing Slides List */}
                    <div className="space-y-2.5">
                        <div className="text-[11px] font-black uppercase tracking-wider text-zinc-500">
                            Configured Slides ({sliders.length})
                        </div>

                        {sliders.length === 0 ? (
                            <div className="py-10 text-center rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40">
                                <Images className="w-8 h-8 text-zinc-300 dark:text-zinc-700 mx-auto mb-2" />
                                <p className="text-xs font-semibold text-zinc-500">
                                    No slider banners uploaded yet.
                                </p>
                                <p className="text-[11px] text-zinc-400 mt-0.5">
                                    Upload one or more banner images above to show a hero slider on Live Offers.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-2.5">
                                {sliders.map((slider, idx) => (
                                    <div
                                        key={slider.id}
                                        className={`p-2.5 rounded-xl border flex flex-col sm:flex-row sm:items-center gap-3 transition-colors ${
                                            slider.is_active
                                                ? "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800"
                                                : "bg-zinc-50/80 dark:bg-zinc-950/40 border-zinc-200/70 dark:border-zinc-800/70 opacity-65"
                                        }`}
                                    >
                                        {/* Thumbnail */}
                                        <div className="relative w-full sm:w-52 aspect-[16/5] rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 shrink-0">
                                            <img
                                                src={slider.image_url}
                                                alt={slider.title || `Slide ${idx + 1}`}
                                                className="w-full h-full object-cover"
                                            />
                                            <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/75 text-white font-mono text-[10px] font-bold">
                                                #{idx + 1}
                                            </span>
                                        </div>

                                        {/* Info */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                                                    {slider.title || `Banner Slide #${idx + 1}`}
                                                </span>
                                                <span
                                                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                                        slider.is_active
                                                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                                            : "bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                                                    }`}
                                                >
                                                    {slider.is_active ? "Visible" : "Hidden"}
                                                </span>
                                            </div>
                                            <div className="text-[10px] text-zinc-400 font-mono truncate mt-0.5">
                                                {slider.image_path}
                                            </div>
                                        </div>

                                        {/* Controls */}
                                        <div className="flex items-center gap-1.5 shrink-0">
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                disabled={idx === 0 || busyId === slider.id}
                                                onClick={() => handleMove(idx, -1)}
                                                title="Move Up"
                                                className="h-8 w-8 p-0"
                                            >
                                                <ArrowUp className="w-3.5 h-3.5" />
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                disabled={idx === sliders.length - 1 || busyId === slider.id}
                                                onClick={() => handleMove(idx, 1)}
                                                title="Move Down"
                                                className="h-8 w-8 p-0"
                                            >
                                                <ArrowDown className="w-3.5 h-3.5" />
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                disabled={busyId === slider.id}
                                                onClick={() => handleToggle(slider)}
                                                title={slider.is_active ? "Hide Slide" : "Show Slide"}
                                                className="h-8 w-8 p-0"
                                            >
                                                {slider.is_active ? (
                                                    <Eye className="w-3.5 h-3.5 text-emerald-600" />
                                                ) : (
                                                    <EyeOff className="w-3.5 h-3.5 text-zinc-400" />
                                                )}
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                disabled={busyId === slider.id}
                                                onClick={() => handleDelete(slider)}
                                                title="Delete Slide"
                                                className="h-8 w-8 p-0 text-rose-600 border-rose-200 hover:bg-rose-50 dark:border-rose-900/50 dark:hover:bg-rose-950/40"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
