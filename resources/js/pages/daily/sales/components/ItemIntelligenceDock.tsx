import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Banknote,
    Calendar,
    ChevronDown,
    Package,
    AlertTriangle,
    Sparkles,
    Tag,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatAmount, formatSafeDate } from "@/lib/format-utils";

export interface DockItem {
    id: number;
    title: string;
    code?: string;
    trade_price?: number;
    retail?: number;
    packing_qty?: number;
    stock_1?: number;
    stock_2?: number;
    available_full?: number;
    available_pcs?: number;
    available_stock?: number;
    total_stock_pcs?: number;
    pt2?: number;
    pt3?: number;
    pt4?: number;
    pt5?: number;
    pt6?: number;
    pt7?: number;
    scheme?: string;
    scheme2?: string;
    last_purchase_date?: string;
    last_purchase_full?: number;
    last_purchase_pcs?: number;
    last_purchase_qty_full?: number;
    last_purchase_qty_pcs?: number;
    last_purchase_rate?: number;
    last_supplier?: string;
    last_supplier_name?: string;
    has_purchases?: boolean;
    avg_purchase_rate?: number;
    has_sales?: boolean;
    avg_sale_rate?: number;
}

interface ItemIntelligenceDockProps {
    item: DockItem | null;
    open: boolean;
    customerCategory?: string | null;
    currentRowRate?: number;
    onApplyRate?: (rate: number) => void;
    onClose: () => void;
}

const toNum = (v: any): number => {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
};

export const ItemIntelligenceDock: React.FC<ItemIntelligenceDockProps> = ({
    item,
    open,
    customerCategory,
    currentRowRate,
    onApplyRate,
    onClose,
}) => {
    const isVisible = Boolean(open && item);

    const packing = Math.max(1, toNum(item?.packing_qty) || 1);
    const totalStock =
        item?.total_stock_pcs !== undefined
            ? toNum(item.total_stock_pcs)
            : item?.available_stock !== undefined
                ? toNum(item.available_stock)
                : toNum(item?.stock_1) * packing + toNum(item?.stock_2);
    const lastFull = item?.last_purchase_full ?? item?.last_purchase_qty_full ?? 0;
    const lastPcs = item?.last_purchase_pcs ?? item?.last_purchase_qty_pcs ?? 0;
    const lastSupplier = item?.last_supplier || item?.last_supplier_name || (item?.has_purchases ? "MARKET_DIRECT" : "N/A");
    const fullCartons =
        item?.available_full !== undefined
            ? toNum(item.available_full)
            : Math.trunc(totalStock / packing);
    const loosePcs =
        item?.available_pcs !== undefined
            ? toNum(item.available_pcs)
            : totalStock % packing;

    const tradePrice = toNum(item?.trade_price);
    const retailPrice = toNum(item?.retail);
    const avgPurchase = toNum(item?.avg_purchase_rate);
    const avgSale = toNum(item?.avg_sale_rate);

    const tiers = React.useMemo(() => {
        if (!item) return [];
        const activeTier = customerCategory || "1";
        return [1, 2, 3, 4, 5, 6, 7]
            .map((num) => {
                const label = num === 1 ? "Base TP" : `T.P ${num}`;
                let percentage = 0;
                let price = tradePrice;
                if (num !== 1) {
                    const key = `pt${num}` as keyof DockItem;
                    percentage = toNum(item[key]);
                    price = Math.round(tradePrice * (1 + percentage / 100));
                }
                const isCustomerTier = String(num) === activeTier;
                if (num !== 1 && percentage === 0 && !isCustomerTier) {
                    return null;
                }
                return { num, label, price, isCustomerTier };
            })
            .filter(Boolean) as Array<{
            num: number;
            label: string;
            price: number;
            isCustomerTier: boolean;
        }>;
    }, [item, tradePrice, customerCategory]);

    return (
        <AnimatePresence initial={false}>
            {isVisible && item && (
                <motion.div
                    key="item-intelligence-dock"
                    initial={{ opacity: 0, y: 18, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: "auto" }}
                    exit={{ opacity: 0, y: 18, height: 0 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    className="overflow-hidden border-t-2 border-orange-500/30 bg-white dark:bg-zinc-950 shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.12)]"
                >
                    {/* Ultra-Compact Header Strip */}
                    <div className="flex items-center justify-between gap-2 px-3 py-1 bg-orange-50/60 dark:bg-orange-950/20 border-b border-zinc-200/80 dark:border-zinc-800">
                        <div className="flex items-center gap-2 min-w-0">
                            <span className="h-1.5 w-1.5 rounded-full bg-orange-500 shrink-0" />
                            <span className="text-[11px] font-black uppercase tracking-tight text-zinc-900 dark:text-zinc-100 truncate">
                                {item.title}
                            </span>
                            {item.code && (
                                <span className="text-[9px] font-mono font-bold text-zinc-500 dark:text-zinc-700 bg-white dark:bg-zinc-900 px-1.5 py-0.25 rounded border border-zinc-200 dark:border-zinc-800 shrink-0">
                                    {item.code}
                                </span>
                            )}
                            {(item.scheme || item.scheme2) && (
                                <span className="hidden md:inline-flex items-center gap-1 text-[9px] font-bold text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 px-1.5 py-0.25 rounded-full truncate max-w-[260px]">
                                    <Tag className="w-2.5 h-2.5 shrink-0" />
                                    {item.scheme || item.scheme2}
                                </span>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            title="Hide item intelligence panel"
                            className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 px-1.5 py-0.5 rounded hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors shrink-0 cursor-pointer"
                        >
                            <span>Hide</span>
                            <ChevronDown className="w-3 h-3" />
                        </button>
                    </div>

                    {/* Compact 12-Col Horizontal Intelligence Grid (~half height, zero dead space) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2 px-2.5 py-2 items-stretch">
                        {/* 1. Stock Summary */}
                        <div className="lg:col-span-2 min-w-0 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-2 flex flex-col justify-between gap-1.5">
                            <div className="flex items-center justify-between gap-1">
                                <span className="text-[9px] font-black uppercase tracking-wider text-zinc-500 flex items-center gap-1 truncate">
                                    <Package className="w-3 h-3 text-orange-500 shrink-0" />
                                    Stock
                                </span>
                                <span className="text-[9px] font-mono font-bold text-zinc-700 shrink-0">
                                    {packing}/ctn
                                </span>
                            </div>

                            <div className="grid grid-cols-2 gap-1.5 flex-1">
                                <div className="bg-white dark:bg-zinc-950 rounded-md border border-zinc-200/70 dark:border-zinc-800 px-2 py-1 flex flex-col justify-center">
                                    <div
                                        className={cn(
                                            "text-xs font-black font-mono leading-tight",
                                            totalStock < 0
                                                ? "text-rose-600 dark:text-rose-400"
                                                : "text-zinc-900 dark:text-zinc-100"
                                        )}
                                    >
                                        {fullCartons}
                                    </div>
                                    <div className="text-[8px] font-bold uppercase tracking-wider text-zinc-700">
                                        Full
                                    </div>
                                </div>
                                <div className="bg-white dark:bg-zinc-950 rounded-md border border-zinc-200/70 dark:border-zinc-800 px-2 py-1 flex flex-col justify-center">
                                    <div
                                        className={cn(
                                            "text-xs font-black font-mono leading-tight",
                                            totalStock < 0
                                                ? "text-rose-600 dark:text-rose-400"
                                                : "text-zinc-900 dark:text-zinc-100"
                                        )}
                                    >
                                        {loosePcs}
                                    </div>
                                    <div className="text-[8px] font-bold uppercase tracking-wider text-zinc-700">
                                        PCS
                                    </div>
                                </div>
                            </div>

                            {totalStock < 0 && (
                                <div className="px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-[8px] font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1">
                                    <AlertTriangle className="w-2.5 h-2.5 shrink-0" />
                                    <span className="truncate">Deficit ({totalStock})</span>
                                </div>
                            )}
                        </div>

                        {/* 2. Pricing T.P Matrix (2 compact rows max) */}
                        <div className="lg:col-span-4 min-w-0 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-2 flex flex-col gap-1.5">
                            <div className="flex items-center justify-between gap-1">
                                <span className="text-[9px] font-black uppercase tracking-wider text-zinc-500 flex items-center gap-1">
                                    <Sparkles className="w-3 h-3 text-orange-500 shrink-0" />
                                    Pricing T.P Matrix
                                </span>
                                {customerCategory && (
                                    <span className="text-[8px] font-bold text-orange-600 dark:text-orange-400 bg-orange-500/10 px-1.5 py-0.25 rounded uppercase">
                                        Cat: Tier {customerCategory}
                                    </span>
                                )}
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-1 flex-1 content-center">
                                {tiers.map((tier) => {
                                    const isCurrentRate =
                                        currentRowRate !== undefined &&
                                        Math.abs(currentRowRate - tier.price) < 0.01;
                                    return (
                                        <button
                                            key={tier.num}
                                            type="button"
                                            onClick={() => onApplyRate?.(tier.price)}
                                            title={`Click to apply ${tier.label} (Rs ${formatAmount(tier.price)})`}
                                            className={cn(
                                                "px-1.5 py-1 rounded-md border flex items-center justify-between gap-1 transition-all text-left cursor-pointer",
                                                tier.isCustomerTier
                                                    ? "bg-orange-500 text-white border-orange-500 shadow-xs hover:bg-orange-600"
                                                    : isCurrentRate
                                                        ? "bg-orange-50 dark:bg-orange-950/40 border-orange-400 text-orange-700 dark:text-orange-300"
                                                        : "bg-white dark:bg-zinc-950 border-zinc-200/80 dark:border-zinc-800 hover:border-orange-400 text-zinc-700 dark:text-zinc-200"
                                            )}
                                        >
                                            <span className="text-[8px] font-bold uppercase tracking-tight opacity-85 truncate">
                                                {tier.num === 1 ? "Base" : `TP${tier.num}`}
                                            </span>
                                            <span className="text-[10px] font-black font-mono shrink-0">
                                                {formatAmount(tier.price)}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* 3. Pricing & Cost Breakdown (2x2 compact grid) */}
                        <div className="lg:col-span-3 min-w-0 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-2 flex flex-col gap-1.5">
                            <div className="flex items-center gap-1">
                                <Banknote className="w-3 h-3 text-purple-500 shrink-0" />
                                <span className="text-[9px] font-black uppercase tracking-wider text-zinc-500">
                                    Pricing & Cost
                                </span>
                            </div>
                            <div className="grid grid-cols-2 gap-1 flex-1">
                                <div className="bg-white dark:bg-zinc-950 rounded-md border border-zinc-200/70 dark:border-zinc-800 px-2 py-1 flex items-center justify-between gap-1">
                                    <span className="text-[8px] font-bold uppercase text-zinc-700">Trade</span>
                                    <span className="text-[10px] font-mono font-black text-purple-600 dark:text-purple-400">
                                        {formatAmount(tradePrice)}
                                    </span>
                                </div>
                                <div className="bg-white dark:bg-zinc-950 rounded-md border border-zinc-200/70 dark:border-zinc-800 px-2 py-1 flex items-center justify-between gap-1">
                                    <span className="text-[8px] font-bold uppercase text-zinc-700">Retail</span>
                                    <span className="text-[10px] font-mono font-black text-orange-600 dark:text-orange-400">
                                        {formatAmount(retailPrice)}
                                    </span>
                                </div>
                                <div className="bg-white dark:bg-zinc-950 rounded-md border border-zinc-200/70 dark:border-zinc-800 px-2 py-1 flex items-center justify-between gap-1">
                                    <span className="text-[8px] font-bold uppercase text-zinc-700">Avg Pur</span>
                                    <span className="text-[10px] font-mono font-black text-emerald-600 dark:text-emerald-400">
                                        {item.has_purchases && avgPurchase > 0 ? formatAmount(avgPurchase) : "New"}
                                    </span>
                                </div>
                                <div className="bg-white dark:bg-zinc-950 rounded-md border border-zinc-200/70 dark:border-zinc-800 px-2 py-1 flex items-center justify-between gap-1">
                                    <span className="text-[8px] font-bold uppercase text-zinc-700">Avg Sale</span>
                                    <span className="text-[10px] font-mono font-black text-blue-600 dark:text-blue-400">
                                        {item.has_sales && avgSale > 0 ? formatAmount(avgSale) : "N/A"}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* 4. Last Purchase History (2x2 compact grid) */}
                        <div className="lg:col-span-3 min-w-0 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-2 flex flex-col gap-1.5">
                            <div className="flex items-center gap-1">
                                <Calendar className="w-3 h-3 text-orange-500 shrink-0" />
                                <span className="text-[9px] font-black uppercase tracking-wider text-zinc-500">
                                    Last Purchase
                                </span>
                            </div>
                            <div className="grid grid-cols-2 gap-1 flex-1">
                                <div className="bg-white dark:bg-zinc-950 rounded-md border border-zinc-200/70 dark:border-zinc-800 px-2 py-1 flex items-center justify-between gap-1 min-w-0">
                                    <span className="text-[8px] font-bold uppercase text-zinc-700 shrink-0">Date</span>
                                    <span className="text-[10px] font-bold text-zinc-800 dark:text-zinc-200 truncate">
                                        {item.has_purchases || item.last_purchase_date
                                            ? formatSafeDate(item.last_purchase_date, "dd MMM yy", "N/A")
                                            : "New"}
                                    </span>
                                </div>
                                <div className="bg-white dark:bg-zinc-950 rounded-md border border-zinc-200/70 dark:border-zinc-800 px-2 py-1 flex items-center justify-between gap-1 min-w-0">
                                    <span className="text-[8px] font-bold uppercase text-zinc-700 shrink-0">Rate</span>
                                    <span className="text-[10px] font-mono font-black text-emerald-600 dark:text-emerald-400 truncate">
                                        Rs {formatAmount(toNum(item.last_purchase_rate))}
                                    </span>
                                </div>
                                <div className="bg-white dark:bg-zinc-950 rounded-md border border-zinc-200/70 dark:border-zinc-800 px-2 py-1 flex items-center justify-between gap-1 min-w-0">
                                    <span className="text-[8px] font-bold uppercase text-zinc-700 shrink-0">Qty</span>
                                    <span className="text-[10px] font-bold font-mono text-zinc-700 dark:text-zinc-300 truncate">
                                        {lastFull}F / {lastPcs}P
                                    </span>
                                </div>
                                <div className="bg-white dark:bg-zinc-950 rounded-md border border-zinc-200/70 dark:border-zinc-800 px-2 py-1 flex items-center justify-between gap-1 min-w-0">
                                    <span className="text-[8px] font-bold uppercase text-zinc-700 shrink-0">Supp</span>
                                    <span
                                        className="text-[10px] font-bold text-zinc-800 dark:text-zinc-200 uppercase truncate"
                                        title={lastSupplier}
                                    >
                                        {lastSupplier}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};
