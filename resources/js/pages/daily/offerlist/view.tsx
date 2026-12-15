// Protocol Archive Surface - Premium View Redesign
import React from "react";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { BreadcrumbItem } from "@/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
    FileText,
    Download,
    ArrowLeft,
    Workflow,
    CalendarClock,
    UserCircle2,
    ShieldCheck,
    BadgeInfo,
    LayoutGrid,
    Sparkles,
    History,
    RefreshCw,
    Megaphone,
    Upload,
    Trash2,
    Image as ImageIcon,
    Loader2,
    Check,
    Clock,
    Percent,
    Search,
    Plus,
    X,
    Tag
} from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { router } from "@inertiajs/react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

const breadcrumbs: BreadcrumbItem[] = [
    { title: "Offers", href: "/offer" },
    { title: "Offer List", href: "/offer/list" },
    { title: "View Offer", href: "#" },
];

interface OfferItem {
    id: number;
    item_id?: number;
    pack_ctn: number;
    loos_ctn: number;
    mrp: number;
    price: number;
    scheme: string;
    items: {
        id?: number;
        title: string;
        category?: {
            name: string;
        };
        companyAccount?: {
            title: string;
        };
        company_account?: {
            title: string;
        };
    };
}

interface PromoDealEntry {
    offer_item_id: number;
    item_id: number;
    discount_percent: number;
}

interface Offer {
    id: number;
    date: string;
    offertype: string;
    promo_enabled?: boolean;
    promo_title?: string | null;
    promo_content?: string | null;
    promo_image?: string | null;
    promo_image_url?: string | null;
    promo_discount_percent?: number | null;
    promo_expires_at?: string | null;
    promo_deals?: PromoDealEntry[] | null;
    account: {
        id: number;
        title: string;
        address: string;
    };
    message_line?: {
        id: number;
        messageline: string;
    } | null;
    items: OfferItem[];
}

interface Props {
    offer: Offer;
}

const formatPrice = (val: number | string | null | undefined) => {
    const n = Number(val ?? 0);
    if (!Number.isFinite(n)) return '0';
    return n.toLocaleString(undefined, { maximumFractionDigits: 2 });
};

const toLocalDateTimeInput = (iso?: string | null): string => {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function View({ offer }: Props) {
    // Read optional ?group_by query param or default to 'company'
    const [groupBy, setGroupBy] = React.useState<'category' | 'company'>(() => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            if (params.get('group_by') === 'category') return 'category';
        }
        return 'company';
    });

    // Promotional Dialog Config State
    const [promoDialogOpen, setPromoDialogOpen] = React.useState(false);
    const [promoEnabled, setPromoEnabled] = React.useState<boolean>(Boolean(offer.promo_enabled));
    const [promoTitle, setPromoTitle] = React.useState<string>(offer.promo_title || "");
    const [promoContent, setPromoContent] = React.useState<string>(offer.promo_content || "");
    const [promoDiscountPercent, setPromoDiscountPercent] = React.useState<string>(
        offer.promo_discount_percent !== undefined && offer.promo_discount_percent !== null
            ? String(offer.promo_discount_percent)
            : ""
    );
    const [promoExpiresAt, setPromoExpiresAt] = React.useState<string>(toLocalDateTimeInput(offer.promo_expires_at));
    const [promoDeals, setPromoDeals] = React.useState<PromoDealEntry[]>(Array.isArray(offer.promo_deals) ? offer.promo_deals : []);
    const [dealSearch, setDealSearch] = React.useState<string>("");
    const [promoImageFile, setPromoImageFile] = React.useState<File | null>(null);
    const [promoPreviewUrl, setPromoPreviewUrl] = React.useState<string | null>(offer.promo_image_url || null);
    const [removePromoImage, setRemovePromoImage] = React.useState<boolean>(false);
    const [savingPromo, setSavingPromo] = React.useState<boolean>(false);
    const [promoSavedNotice, setPromoSavedNotice] = React.useState<string | null>(null);
    const fileInputRef = React.useRef<HTMLInputElement | null>(null);

    React.useEffect(() => {
        setPromoEnabled(Boolean(offer.promo_enabled));
        setPromoTitle(offer.promo_title || "");
        setPromoContent(offer.promo_content || "");
        setPromoDiscountPercent(
            offer.promo_discount_percent !== undefined && offer.promo_discount_percent !== null
                ? String(offer.promo_discount_percent)
                : ""
        );
        setPromoExpiresAt(toLocalDateTimeInput(offer.promo_expires_at));
        setPromoDeals(Array.isArray(offer.promo_deals) ? offer.promo_deals : []);
        setPromoPreviewUrl(offer.promo_image_url || null);
        setPromoImageFile(null);
        setRemovePromoImage(false);
    }, [
        offer.id,
        offer.promo_enabled,
        offer.promo_title,
        offer.promo_content,
        offer.promo_image_url,
        offer.promo_discount_percent,
        offer.promo_expires_at,
        offer.promo_deals,
    ]);

    const offerItemsById = React.useMemo(() => {
        const map = new Map<number, OfferItem>();
        (offer.items || []).forEach((it) => map.set(it.id, it));
        return map;
    }, [offer.items]);

    const dealSearchResults = React.useMemo(() => {
        const q = dealSearch.trim().toLowerCase();
        if (!q) return [];
        const selectedIds = new Set(promoDeals.map((d) => d.offer_item_id));
        return (offer.items || [])
            .filter((it) => {
                if (selectedIds.has(it.id)) return false;
                const title = (it.items?.title || "").toLowerCase();
                const comp = (it.items?.companyAccount?.title || it.items?.company_account?.title || "").toLowerCase();
                return title.includes(q) || comp.includes(q);
            })
            .slice(0, 8);
    }, [dealSearch, offer.items, promoDeals]);

    const handleAddDealItem = (it: OfferItem) => {
        const defaultPct = Number(promoDiscountPercent) > 0 ? Number(promoDiscountPercent) : 5;
        setPromoDeals((prev) => [
            ...prev,
            {
                offer_item_id: it.id,
                item_id: Number(it.item_id || it.items?.id || 0),
                discount_percent: defaultPct,
            },
        ]);
        setDealSearch("");
    };

    const handleUpdateDealPercent = (offerItemId: number, rawVal: string) => {
        const num = rawVal === "" ? 0 : Math.max(0, Math.min(100, Number(rawVal) || 0));
        setPromoDeals((prev) =>
            prev.map((d) => (d.offer_item_id === offerItemId ? { ...d, discount_percent: num } : d))
        );
    };

    const handleRemoveDealItem = (offerItemId: number) => {
        setPromoDeals((prev) => prev.filter((d) => d.offer_item_id !== offerItemId));
    };

    const handlePromoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setPromoImageFile(file);
        setRemovePromoImage(false);
        const objectUrl = URL.createObjectURL(file);
        setPromoPreviewUrl(objectUrl);
    };

    const handleRemovePromoImage = () => {
        setPromoImageFile(null);
        setPromoPreviewUrl(null);
        setRemovePromoImage(true);
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    const handleSavePromo = () => {
        setSavingPromo(true);
        setPromoSavedNotice(null);

        const payload: Record<string, any> = {
            promo_enabled: promoEnabled ? 1 : 0,
            promo_title: promoTitle,
            promo_content: promoContent,
            promo_discount_percent: promoDiscountPercent !== "" ? Number(promoDiscountPercent) : "",
            promo_expires_at: promoExpiresAt || "",
            promo_deals: JSON.stringify(promoDeals),
            remove_promo_image: removePromoImage ? 1 : 0,
        };
        if (promoImageFile) {
            payload.promo_image = promoImageFile;
        }

        router.post(`/offer-list/${offer.id}/promo`, payload, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setSavingPromo(false);
                setPromoSavedNotice("Saved! Promotional deal popup updated.");
                setTimeout(() => {
                    setPromoDialogOpen(false);
                    setPromoSavedNotice(null);
                }, 700);
            },
            onError: () => {
                setSavingPromo(false);
            },
        });
    };

    // Group items and sort both groups and items A-Z
    const groupedItems = React.useMemo(() => {
        const rawGroups = (offer.items || []).reduce((acc, item) => {
            let groupName = "Uncategorized";
            if (groupBy === 'company') {
                groupName = item.items?.companyAccount?.title || item.items?.company_account?.title || "No Company";
            } else {
                groupName = item.items?.category?.name || "Uncategorized";
            }
            groupName = groupName.trim();
            if (!acc[groupName]) {
                acc[groupName] = [];
            }
            acc[groupName].push(item);
            return acc;
        }, {} as Record<string, OfferItem[]>);

        // Sort groups A-Z and items within each group A-Z
        const sortedGroups: Record<string, OfferItem[]> = {};
        const sortedKeys = Object.keys(rawGroups).sort((a, b) =>
            a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true })
        );

        for (const key of sortedKeys) {
            sortedGroups[key] = [...rawGroups[key]].sort((a, b) =>
                (a.items?.title || '').localeCompare(b.items?.title || '', undefined, { sensitivity: 'base', numeric: true })
            );
        }

        return sortedGroups;
    }, [offer.items, groupBy]);

    return (
        <SidebarProvider>
            <AppSidebar variant="inset" />
            <SidebarInset className="bg-zinc-50/50 dark:bg-zinc-950/50">
                <SiteHeader breadcrumbs={breadcrumbs} />

                <div className="p-3 sm:p-6 lg:p-10 space-y-6 sm:space-y-8 max-w-[1600px] mx-auto w-full min-w-0">
                    {/* Page Header */}
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="space-y-2"
                        >
                            <div className="flex items-center gap-2 text-orange-500 font-black text-[10px] uppercase tracking-[0.3em]">
                                <Workflow className="h-3 w-3" />
                                <span>Offer Details</span>
                            </div>
                            <h1 className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight">
                                Offer Details #{offer.id.toString().padStart(4, '0')}
                            </h1>
                            <p className="text-xs sm:text-sm text-zinc-500 font-medium">
                                View details of this price offer.
                            </p>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto"
                        >
                            <Button
                                variant="outline"
                                onClick={() => router.visit('/offer-list')}
                                className="w-full sm:w-auto rounded-xl border-zinc-200 dark:border-zinc-800 text-[11px] font-black uppercase tracking-widest h-11 sm:h-12 px-6 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all"
                            >
                                <ArrowLeft className="mr-2 h-4 w-4 shrink-0" />
                                Back to List
                            </Button>
                            <div className="grid grid-cols-2 sm:flex sm:flex-row gap-2 h-auto sm:h-12 w-full sm:w-auto">
                                <Button
                                    variant="outline"
                                    onClick={() => window.open(`/offer-list/${offer.id}/pdf?group_by=category`, '_blank')}
                                    className="rounded-xl border-zinc-200 dark:border-zinc-800 text-[9px] font-black uppercase tracking-widest px-3 sm:px-4 h-11 sm:h-full"
                                >
                                    <LayoutGrid className="mr-1.5 sm:mr-2 h-3.5 w-3.5 shrink-0" /> Cat Print
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={() => window.open(`/offer-list/${offer.id}/pdf?group_by=company`, '_blank')}
                                    className="rounded-xl border-zinc-200 dark:border-zinc-800 text-[9px] font-black uppercase tracking-widest px-3 sm:px-4 h-11 sm:h-full"
                                >
                                    <History className="mr-1.5 sm:mr-2 h-3.5 w-3.5 shrink-0" /> Com Print
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={() => setPromoDialogOpen(true)}
                                    className={cn(
                                        "rounded-xl text-[9px] font-black uppercase tracking-widest px-3 sm:px-4 h-11 sm:h-full transition-all relative",
                                        offer.promo_enabled
                                            ? "border-emerald-500/40 text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500 hover:text-white"
                                            : "border-orange-500/30 text-orange-600 dark:text-orange-400 bg-orange-500/10 hover:bg-orange-500 hover:text-white"
                                    )}
                                    title="Configure promotional popup image & content shown on /live-offers"
                                >
                                    <Megaphone className="mr-1.5 h-3.5 w-3.5 shrink-0" />
                                    Promo Popup
                                    {offer.promo_enabled && (
                                        <span className="ml-1.5 inline-block h-2 w-2 rounded-full bg-emerald-500" />
                                    )}
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={() => {
                                        if (confirm("Are you sure you want to recalculate and sync prices for all items in this offer using current Item Master prices?")) {
                                            router.post(`/offer-list/${offer.id}/sync-prices`);
                                        }
                                    }}
                                    className="rounded-xl border-amber-500/30 text-amber-600 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500 hover:text-white text-[9px] font-black uppercase tracking-widest px-3 sm:px-4 h-11 sm:h-full transition-all"
                                    title="Synchronize offer prices with Item Master setup"
                                >
                                    <RefreshCw className="mr-1.5 h-3.5 w-3.5 shrink-0" /> Sync Prices
                                </Button>
                                <Button
                                    onClick={() => window.location.href = `/offer-list/${offer.id}/download`}
                                    className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl px-3 sm:px-6 h-11 sm:h-full font-black text-[10px] sm:text-[11px] uppercase tracking-widest shadow-lg shadow-orange-500/20"
                                >
                                    <Download className="mr-1.5 sm:mr-2 h-3.5 sm:h-4 w-3.5 sm:w-4 shrink-0" /> Download
                                </Button>
                            </div>
                        </motion.div>
                    </div>

                    {/* Meta Surface */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                    >
                        <Card className="p-8 border-zinc-200 dark:border-zinc-800 rounded-md shadow-sm bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xl relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
                                <Sparkles className="h-24 w-24 text-orange-500" />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6 lg:gap-8 items-start relative z-10">
                                <div className="col-span-1 md:col-span-2 lg:col-span-3 space-y-2">
                                    <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-tighter text-zinc-400">
                                        <CalendarClock className="h-3 w-3" />
                                        Offer Date
                                    </div>
                                    <div className="h-11 flex items-center px-4 bg-zinc-100/50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700 rounded-sm font-black tabular-nums text-zinc-600 w-full truncate">
                                        {(() => {
                                            if (!offer.date) return '-';
                                            const parts = offer.date.split('T')[0].split('-');
                                            if (parts.length === 3) {
                                                const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
                                                return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
                                            }
                                            return new Date(offer.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
                                        })()}
                                    </div>
                                </div>

                                <div className="col-span-1 md:col-span-2 lg:col-span-5 space-y-2">
                                    <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-tighter text-zinc-400">
                                        <UserCircle2 className="h-3 w-3" />
                                        Customer
                                    </div>
                                    <div className="flex bg-white/50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-700 min-h-[44px] lg:h-24 rounded-sm p-4 relative overflow-hidden flex-col justify-center">
                                        <div className="relative z-10">
                                            <p className="text-sm font-black text-zinc-900 dark:text-zinc-100 uppercase italic">
                                                {offer.account?.title || "General Customer"}
                                            </p>
                                            <p className="text-[10px] font-bold text-zinc-500 mt-1 max-w-[250px] truncate md:whitespace-normal">
                                                {offer.account?.address || "Commercial Protocol Lead"}
                                            </p>
                                        </div>
                                        <div className="absolute -right-4 -bottom-4 opacity-[0.03] pointer-events-none">
                                            <UserCircle2 className="h-20 w-20" />
                                        </div>
                                    </div>
                                </div>

                                <div className="col-span-1 md:col-span-2 lg:col-span-4 space-y-2">
                                    <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-tighter text-zinc-400">
                                        <FileText className="h-3 w-3" />
                                        Message
                                    </div>
                                    <div className="min-h-[44px] lg:min-h-[64px] p-4 bg-zinc-50/50 dark:bg-zinc-950/20 border border-zinc-200/50 dark:border-zinc-800/50 rounded-md text-[10px] font-bold text-zinc-500 italic leading-relaxed">
                                        {offer.message_line?.messageline || "No message."}
                                    </div>
                                </div>
                            </div>
                        </Card>
                    </motion.div>

                    {/* Grouping Toggle */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 px-2">
                        <div className="flex items-center gap-2">
                            <span className="text-[11px] font-black uppercase tracking-wider text-zinc-400">Group By:</span>
                            <div className="inline-flex rounded-xl p-1 bg-zinc-200/60 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700">
                                <button
                                    type="button"
                                    onClick={() => setGroupBy('company')}
                                    className={cn(
                                        "px-3 py-1.5 rounded-lg text-xs font-bold transition-all",
                                        groupBy === 'company'
                                            ? "bg-white dark:bg-zinc-900 text-orange-600 dark:text-orange-400 shadow-sm"
                                            : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                                    )}
                                >
                                    Company (A-Z)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setGroupBy('category')}
                                    className={cn(
                                        "px-3 py-1.5 rounded-lg text-xs font-bold transition-all",
                                        groupBy === 'category'
                                            ? "bg-white dark:bg-zinc-900 text-orange-600 dark:text-orange-400 shadow-sm"
                                            : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                                    )}
                                >
                                    Category (A-Z)
                                </button>
                            </div>
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                            Alphabetical Order A &rarr; Z
                        </span>
                    </div>

                    {/* Manifest Archives */}
                    <div className="space-y-10 pb-20">
                        <AnimatePresence>
                            {Object.entries(groupedItems).map(([category, items], catIdx) => (
                                <motion.div
                                    key={category}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.2 + (catIdx * 0.1) }}
                                    className="space-y-4"
                                >
                                    <div className="flex items-center gap-3 px-4">
                                        <div className="h-1.5 w-1.5 rounded-full bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.6)]" />
                                        <span className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-400">
                                            {category} <span className="text-zinc-300 dark:text-zinc-600 px-2">/</span> {items.length} Items
                                        </span>
                                    </div>

                                    <Card className="border-zinc-200 dark:border-zinc-800 rounded-md shadow-sm bg-white/50 dark:bg-zinc-900/50 backdrop-blur-md overflow-hidden">
                                        <div className="overflow-x-auto touch-scroll-x w-full">
                                            <table className="w-full text-left border-collapse flex flex-col md:table">
                                                <thead className="hidden md:table-header-group">
                                                    <tr className="border-b border-zinc-200 dark:border-zinc-800 h-14 bg-zinc-50/50 dark:bg-zinc-950/20">
                                                        <th className="px-6 text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400">Item</th>
                                                        {offer.offertype === '1' && (
                                                            <>
                                                                <th className="px-4 text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 text-center">Carton Price</th>
                                                                <th className="px-4 text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 text-center">Loose Ctn Price</th>
                                                            </>
                                                        )}
                                                        <th className="px-4 text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 text-center">Retail Price</th>
                                                        <th className="px-4 text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400">Scheme</th>
                                                        {offer.offertype === '2' && <th className="px-8 text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 text-right">Price</th>}
                                                    </tr>
                                                </thead>
                                                <tbody className="flex flex-col md:table-row-group">
                                                    {items.map((item, idx) => (
                                                        <tr
                                                            key={item.id}
                                                            className="border-b border-zinc-100 dark:border-zinc-800/50 hover:bg-orange-500/[0.02] dark:hover:bg-orange-500/[0.02] transition-colors md:h-16 flex flex-col md:table-row p-4 md:p-0 gap-2 md:gap-0"
                                                        >
                                                            <td className="md:px-6 block md:table-cell pb-2 md:pb-0 border-b border-dashed border-zinc-100 dark:border-zinc-800 md:border-none">
                                                                <div className="flex flex-col">
                                                                    <span className="text-[11px] font-black text-zinc-900 dark:text-zinc-100 uppercase italic leading-none">
                                                                        {item.items.title}
                                                                    </span>
                                                                    <span className="text-[8px] font-bold text-zinc-400 tracking-widest mt-1">
                                                                        {groupBy === 'company'
                                                                            ? (item.items.category?.name ? `CAT: ${item.items.category.name}` : `ID: ${item.id}`)
                                                                            : (item.items.companyAccount?.title ? `COM: ${item.items.companyAccount.title}` : `ID: ${item.id}`)
                                                                        }
                                                                    </span>
                                                                </div>
                                                            </td>
                                                            {offer.offertype === '1' && (
                                                                <>
                                                                    <td className="md:px-4 py-1 md:py-0 block md:table-cell">
                                                                        <div className="flex flex-row justify-between md:justify-center items-center">
                                                                            <span className="text-[8px] font-black uppercase tracking-tighter text-zinc-400 leading-none md:hidden block">Carton Price</span>
                                                                            <span className="text-xs font-black tabular-nums text-zinc-600 dark:text-zinc-400">Rs {formatPrice(item.pack_ctn)}</span>
                                                                        </div>
                                                                    </td>
                                                                    <td className="md:px-4 py-1 md:py-0 block md:table-cell">
                                                                        <div className="flex flex-row justify-between md:justify-center items-center">
                                                                            <span className="text-[8px] font-black uppercase tracking-tighter text-zinc-400 leading-none md:hidden block">Loose Ctn Price</span>
                                                                            <span className="text-xs font-black tabular-nums text-zinc-600 dark:text-zinc-400">Rs {formatPrice(item.loos_ctn)}</span>
                                                                        </div>
                                                                    </td>
                                                                </>
                                                            )}
                                                            <td className="md:px-4 py-1 md:py-0 block md:table-cell">
                                                                <div className="flex flex-row justify-between md:justify-center items-center">
                                                                    <span className="text-[8px] font-black uppercase tracking-tighter text-zinc-400 leading-none md:hidden block">Retail Price</span>
                                                                    <span className="text-xs font-black tabular-nums text-zinc-600 dark:text-zinc-400">Rs {formatPrice(item.mrp)}</span>
                                                                </div>
                                                            </td>
                                                            <td className="md:px-4 py-1 md:py-0 block md:table-cell">
                                                                <div className="flex flex-row space-x-2 md:space-x-0 md:flex-col justify-start items-center md:items-start text-xs font-bold text-zinc-500 italic">
                                                                    <span className="text-[8px] font-black uppercase tracking-tighter text-zinc-400 leading-none md:hidden block shrink-0">Scheme:</span>
                                                                    <span className="truncate">{item.scheme || "---"}</span>
                                                                </div>
                                                            </td>
                                                            {offer.offertype === '2' && (
                                                                <td className="md:px-8 py-2 md:py-0 block md:table-cell mt-2 md:mt-0 font-bold border-t border-zinc-100 dark:border-zinc-800 border-dashed md:border-none flex flex-row justify-between items-center text-right">
                                                                    <span className="text-[8px] font-black uppercase tracking-tighter text-zinc-400 leading-none md:hidden block">Price</span>
                                                                    <div className="flex flex-col items-end">
                                                                        <span className="text-sm font-black tabular-nums text-orange-600 dark:text-orange-400">
                                                                            <span className="text-[10px] mr-1 opacity-50 font-bold">Rs</span>
                                                                            {formatPrice(item.price)}
                                                                        </span>
                                                                        <div className="flex items-center gap-1 mt-0.5">
                                                                            <div className="h-1 w-1 rounded-full bg-emerald-500" />
                                                                            <span className="text-[8px] font-black uppercase tracking-widest text-zinc-400">Synchronized</span>
                                                                        </div>
                                                                    </div>
                                                                </td>
                                                            )}
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </Card>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </div>

                    {/* View Footer */}
                    <div className="fixed bottom-6 md:bottom-10 left-1/2 -translate-x-1/2 z-50 w-[95%] max-w-sm md:max-w-max md:w-auto">
                        <motion.div
                            initial={{ opacity: 0, y: 50 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-zinc-900/95 dark:bg-zinc-100/95 backdrop-blur-xl border border-white/10 dark:border-black/5 rounded-2xl md:rounded-full px-6 py-4 md:px-8 md:py-4 shadow-2xl flex flex-row items-center justify-between gap-4 md:gap-10"
                        >
                            <div className="flex flex-col shrink-0">
                                <span className="text-[8px] font-black text-white/40 dark:text-black/40 uppercase tracking-[0.2em] mb-0.5">Total Items</span>
                                <span className="text-sm md:text-lg font-black text-orange-500 leading-none">{offer.items.length} ACTIVE</span>
                            </div>
                            <div className="hidden md:block h-8 w-px bg-white/10 dark:bg-black/5" />
                            <div className="flex items-center gap-3 justify-end w-full md:w-auto">
                                <Button
                                    variant="ghost"
                                    onClick={() => window.open(`/offer-list/${offer.id}/pdf`, '_blank')}
                                    className="text-white dark:text-zinc-900 hover:bg-white/10 dark:hover:bg-black/5 font-black text-[10px] uppercase tracking-widest px-2 md:px-4 shrink-0"
                                >
                                    <FileText className="md:mr-2 h-4 w-4" /> <span className="hidden md:inline">Print PDF</span>
                                </Button>
                                <Button
                                    onClick={() => router.visit('/offer-list')}
                                    className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl md:rounded-full px-4 md:px-6 h-9 font-black text-[10px] uppercase tracking-widest transition-all shadow-lg shadow-orange-500/30 flex-1 md:flex-none shrink-0 text-center"
                                >
                                    Back <span className="hidden md:inline">&nbsp;to List</span>
                                </Button>
                            </div>
                        </motion.div>
                    </div>
                    {/* Promotional Popup Configuration Dialog */}
                    <Dialog open={promoDialogOpen} onOpenChange={setPromoDialogOpen}>
                        <DialogContent className="max-w-2xl w-[95vw] sm:w-full rounded-2xl p-5 sm:p-6 max-h-[90vh] overflow-y-auto custom-scrollbar">
                            <DialogHeader>
                                <DialogTitle className="flex items-center gap-2 text-base sm:text-lg font-extrabold tracking-tight">
                                    <Megaphone className="h-5 w-5 text-orange-500" />
                                    Promotional Deal &amp; Popup Settings
                                </DialogTitle>
                                <DialogDescription className="text-xs">
                                    Configure banner, countdown timer, and featured deal items with % OFF shown on <span className="font-mono font-semibold">/live-offers</span> (display showcase only; cart prices stay unchanged).
                                </DialogDescription>
                            </DialogHeader>

                            <div className="space-y-4 py-2">
                                {/* Enable / Disable Toggle */}
                                <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                                    <div className="space-y-0.5 pr-3">
                                        <Label htmlFor="promo-enabled-switch" className="text-xs font-bold uppercase tracking-wider cursor-pointer">
                                            Show Promotional Dialog
                                        </Label>
                                        <p className="text-[11px] text-zinc-500">
                                            Display this popup on Live Offers page load (once per session).
                                        </p>
                                    </div>
                                    <Switch
                                        id="promo-enabled-switch"
                                        checked={promoEnabled}
                                        onCheckedChange={setPromoEnabled}
                                    />
                                </div>

                                {/* Timer & Headline % OFF Row */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="promo-expires-input" className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 flex items-center gap-1.5">
                                            <Clock className="w-3.5 h-3.5 text-orange-500" />
                                            Deal End Date &amp; Time
                                        </Label>
                                        <div className="flex items-center gap-1.5">
                                            <Input
                                                id="promo-expires-input"
                                                type="datetime-local"
                                                value={promoExpiresAt}
                                                onChange={(e) => setPromoExpiresAt(e.target.value)}
                                                className="h-10 rounded-xl text-xs font-mono"
                                            />
                                            {promoExpiresAt && (
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => setPromoExpiresAt("")}
                                                    className="h-10 w-10 shrink-0 rounded-xl text-zinc-400 hover:text-rose-500"
                                                    title="Clear timer"
                                                >
                                                    <X className="w-4 h-4" />
                                                </Button>
                                            )}
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="promo-discount-input" className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 flex items-center gap-1.5">
                                            <Percent className="w-3.5 h-3.5 text-orange-500" />
                                            Headline % OFF Badge (Optional)
                                        </Label>
                                        <Input
                                            id="promo-discount-input"
                                            type="number"
                                            min={0}
                                            max={100}
                                            step="0.5"
                                            value={promoDiscountPercent}
                                            onChange={(e) => setPromoDiscountPercent(e.target.value)}
                                            placeholder="e.g. 15 (shows UP TO 15% OFF)"
                                            className="h-10 rounded-xl text-sm"
                                        />
                                    </div>
                                </div>

                                {/* Promo Image Upload */}
                                <div className="space-y-2">
                                    <Label className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                                        Promotional Banner Image
                                    </Label>
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp,image/gif"
                                        onChange={handlePromoFileChange}
                                        className="hidden"
                                    />

                                    {promoPreviewUrl ? (
                                        <div className="relative rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3 flex flex-col items-center gap-2.5">
                                            <img
                                                src={promoPreviewUrl}
                                                alt="Promotional preview"
                                                className="max-h-40 w-full object-contain rounded-lg"
                                            />
                                            <div className="flex items-center gap-2 w-full justify-end">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => fileInputRef.current?.click()}
                                                    className="text-xs h-8 rounded-lg"
                                                >
                                                    <Upload className="w-3.5 h-3.5 mr-1.5" />
                                                    Change Image
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={handleRemovePromoImage}
                                                    className="text-xs h-8 rounded-lg text-rose-600 border-rose-200 hover:bg-rose-50 dark:border-rose-900 dark:hover:bg-rose-950"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                                                    Remove
                                                </Button>
                                            </div>
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => fileInputRef.current?.click()}
                                            className="w-full h-28 rounded-xl border-2 border-dashed border-zinc-300 dark:border-zinc-700 hover:border-orange-500 bg-zinc-50/70 dark:bg-zinc-900/50 flex flex-col items-center justify-center gap-1 text-zinc-500 hover:text-orange-600 transition-colors cursor-pointer"
                                        >
                                            <ImageIcon className="w-6 h-6 opacity-70" />
                                            <span className="text-xs font-bold">Click to upload promotional banner / image</span>
                                            <span className="text-[10px] text-zinc-400">JPG, PNG, WEBP, or GIF (max 4MB)</span>
                                        </button>
                                    )}
                                </div>

                                {/* Promo Title & Content */}
                                <div className="space-y-3">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="promo-title-input" className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                                            Title
                                        </Label>
                                        <Input
                                            id="promo-title-input"
                                            value={promoTitle}
                                            onChange={(e) => setPromoTitle(e.target.value)}
                                            placeholder="e.g. Flash Wholesale Deal — Limited Time!"
                                            className="h-10 rounded-xl text-sm"
                                            maxLength={255}
                                        />
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="promo-content-input" className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                                            Content / Description
                                        </Label>
                                        <Textarea
                                            id="promo-content-input"
                                            value={promoContent}
                                            onChange={(e) => setPromoContent(e.target.value)}
                                            placeholder="Write promotional details, schemes, or announcements..."
                                            rows={3}
                                            className="rounded-xl text-sm resize-y"
                                        />
                                    </div>
                                </div>

                                {/* Featured Deal Items Selector */}
                                <div className="space-y-2.5 p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800">
                                    <div className="flex items-center justify-between">
                                        <Label className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-200 flex items-center gap-1.5">
                                            <Tag className="w-3.5 h-3.5 text-orange-500" />
                                            Featured Deal Items ({promoDeals.length})
                                        </Label>
                                        <span className="text-[10px] font-medium text-zinc-400">Set individual % OFF per item</span>
                                    </div>

                                    {/* Search Offer Items */}
                                    <div className="relative">
                                        <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                        <Input
                                            value={dealSearch}
                                            onChange={(e) => setDealSearch(e.target.value)}
                                            placeholder="Search items in this offer to add as a deal..."
                                            className="h-9 pl-8 rounded-xl text-xs bg-white dark:bg-zinc-950"
                                        />
                                        {dealSearchResults.length > 0 && (
                                            <div className="absolute left-0 right-0 top-10 z-30 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl max-h-52 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800">
                                                {dealSearchResults.map((it) => {
                                                    const baseRate = Number(it.pack_ctn) > 0 ? Number(it.pack_ctn) : Number(it.price || it.loos_ctn || 0);
                                                    const comp = it.items?.companyAccount?.title || it.items?.company_account?.title || "";
                                                    return (
                                                        <button
                                                            key={it.id}
                                                            type="button"
                                                            onClick={() => handleAddDealItem(it)}
                                                            className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-orange-50 dark:hover:bg-orange-950/30 transition-colors"
                                                        >
                                                            <div className="min-w-0">
                                                                <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                                                                    {it.items?.title}
                                                                </p>
                                                                <p className="text-[10px] text-zinc-400 truncate">
                                                                    {comp ? `${comp} · ` : ""}Rs {formatPrice(baseRate)}
                                                                </p>
                                                            </div>
                                                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-orange-600 bg-orange-500/10 px-2 py-1 rounded-lg shrink-0">
                                                                <Plus className="w-3 h-3" /> Add
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>

                                    {/* Selected Deal Items List */}
                                    {promoDeals.length > 0 ? (
                                        <div className="space-y-2 max-h-56 overflow-y-auto pr-0.5">
                                            {promoDeals.map((deal) => {
                                                const matched = offerItemsById.get(deal.offer_item_id);
                                                const baseRate = matched
                                                    ? (Number(matched.pack_ctn) > 0 ? Number(matched.pack_ctn) : Number(matched.price || matched.loos_ctn || 0))
                                                    : 0;
                                                const discounted = baseRate > 0 ? Math.max(0, baseRate * (1 - (deal.discount_percent || 0) / 100)) : 0;
                                                return (
                                                    <div
                                                        key={deal.offer_item_id}
                                                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                                                    >
                                                        <div className="min-w-0 flex-1">
                                                            <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                                                                {matched?.items?.title || `Item #${deal.offer_item_id}`}
                                                            </p>
                                                            {baseRate > 0 && (
                                                                <p className="text-[11px] font-mono text-zinc-500 mt-0.5">
                                                                    <span className="line-through mr-1.5">Rs {formatPrice(baseRate)}</span>
                                                                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                                                        Rs {formatPrice(Math.round(discounted * 100) / 100)}
                                                                    </span>
                                                                </p>
                                                            )}
                                                        </div>
                                                        <div className="flex items-center gap-2 shrink-0">
                                                            <div className="flex items-center gap-1">
                                                                <Input
                                                                    type="number"
                                                                    min={0}
                                                                    max={100}
                                                                    step="0.5"
                                                                    value={deal.discount_percent === 0 ? "" : deal.discount_percent}
                                                                    onChange={(e) => handleUpdateDealPercent(deal.offer_item_id, e.target.value)}
                                                                    placeholder="0"
                                                                    className="w-16 h-8 text-xs font-bold text-center rounded-lg"
                                                                />
                                                                <span className="text-[11px] font-bold text-orange-600 whitespace-nowrap">% OFF</span>
                                                            </div>
                                                            <Button
                                                                type="button"
                                                                variant="ghost"
                                                                size="icon"
                                                                onClick={() => handleRemoveDealItem(deal.offer_item_id)}
                                                                className="h-8 w-8 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950"
                                                            >
                                                                <X className="w-3.5 h-3.5" />
                                                            </Button>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <p className="text-[11px] text-zinc-400 text-center py-2">
                                            No deal items selected yet. Search above to feature discounted items in the popup.
                                        </p>
                                    )}
                                </div>

                                {promoSavedNotice && (
                                    <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-3 py-2 rounded-xl">
                                        <Check className="w-4 h-4 shrink-0" />
                                        <span>{promoSavedNotice}</span>
                                    </div>
                                )}
                            </div>

                            <DialogFooter className="gap-2 sm:gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setPromoDialogOpen(false)}
                                    disabled={savingPromo}
                                    className="rounded-xl"
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="button"
                                    onClick={handleSavePromo}
                                    disabled={savingPromo}
                                    className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-bold"
                                >
                                    {savingPromo ? (
                                        <>
                                            <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                                            Saving...
                                        </>
                                    ) : (
                                        "Save Promo Settings"
                                    )}
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
}
