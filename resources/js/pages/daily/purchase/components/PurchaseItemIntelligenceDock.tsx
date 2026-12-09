import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Calendar,
    Building2,
    Layers,
    TrendingUp,
    ShieldCheck,
    History,
    ChevronDown,
    AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatAmount, formatSafeDate } from "@/lib/format-utils";

export interface PurchaseDockItem {
    id: number;
    title: string;
    code?: string;
    company?: string | number;
    trade_price?: number;
    retail?: number;
    packing_qty?: number;
    stock_1?: number;
    stock_2?: number;
    available_full?: number;
    available_pcs?: number;
    available_stock?: number;
    total_stock_pcs?: number;
    last_purchase_date?: string;
    last_purchase_rate?: number;
    last_supplier_name?: string;
    last_purchase_qty_full?: number;
    last_purchase_qty_pcs?: number;
    last_purchase_total?: number;
    has_purchases?: boolean;
    avg_purchase_rate?: number;
}

interface PurchaseItemIntelligenceDockProps {
    item: PurchaseDockItem | null;
    open: boolean;
    onApplyRate?: (rate: number) => void;
    onClose: () => void;
}

const toNum = (v: any): number => {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
};

export const PurchaseItemIntelligenceDock: React.FC<PurchaseItemIntelligenceDockProps> = ({
    item,
    open,
    onApplyRate,
    onClose,
}) => {
    const isVisible = Boolean(open && item);

    const packing = Math.max(1, toNum(item?.packing_qty) || 1);
    const totalStock =
        item?.available_stock !== undefined
            ? toNum(item.available_stock)
            : item?.total_stock_pcs !== undefined
                ? toNum(item.total_stock_pcs)
                : toNum(item?.stock_1) * packing + toNum(item?.stock_2);
    const stockFull =
        item?.available_full !== undefined
            ? toNum(item.available_full)
            : Math.trunc(totalStock / packing);
    const stockPcs =
        item?.available_pcs !== undefined
            ? toNum(item.available_pcs)
            : totalStock % packing;

    const tradeRate = toNum(item?.trade_price);
    const retailRate = toNum(item?.retail);
    const avgPurchase = toNum(item?.avg_purchase_rate);
    const lastRate = toNum(item?.last_purchase_rate);
    const lastFull = toNum(item?.last_purchase_qty_full);
    const lastPcs = toNum(item?.last_purchase_qty_pcs);
    const lastTotal = toNum(item?.last_purchase_total);
    const hasLastPurchase = Boolean(item?.has_purchases || item?.last_purchase_date);

    return (
        <AnimatePresence initial={false}>
            {isVisible && item && (
                <motion.div
                    key="purchase-item-intelligence-dock"
                    initial={{ opacity: 0, y: 18, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: "auto" }}
                    exit={{ opacity: 0, y: 18, height: 0 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    className="overflow-hidden border-t-2 border-orange-500/30 bg-white dark:bg-zinc-950 shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.12)]"
                >
                    {/* Compact Top Strip with Hide Toggle */}
                    <div className="flex items-center justify-between gap-2 px-3 py-1 bg-zinc-50 dark:bg-zinc-900/70 border-b border-zinc-200/70 dark:border-zinc-800">
                        <span className="text-[9px] font-black uppercase tracking-widest text-zinc-500">
                            Purchase Item Intelligence
                        </span>
                        <button
                            type="button"
                            onClick={onClose}
                            title="Hide item intelligence panel"
                            className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 px-2 py-0.5 rounded-md hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                        >
                            <span>Hide</span>
                            <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                    </div>

                    {/* 3-Column Horizontal Layout matching Purchase Audit Card */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 p-3 items-stretch">
                        {/* 1. Orange Item Hero Card */}
                        <div className="lg:col-span-3 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 text-white p-3.5 shadow-sm flex flex-col justify-between">
                            <div>
                                <div className="flex items-center justify-between gap-2 mb-2.5">
                                    <span className="px-2 py-0.5 rounded-md bg-white/20 text-[10px] font-mono font-bold">
                                        #{item.id}
                                    </span>
                                    <span
                                        className={cn(
                                            "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider",
                                            totalStock < 0
                                                ? "bg-rose-900/50 text-rose-100"
                                                : "bg-white/20 text-white"
                                        )}
                                    >
                                        <span
                                            className={cn(
                                                "w-1.5 h-1.5 rounded-full",
                                                totalStock < 0 ? "bg-rose-300" : "bg-white"
                                            )}
                                        />
                                        {totalStock} IN STOCK
                                    </span>
                                </div>
                                <div
                                    className="text-sm font-black uppercase tracking-tight leading-snug line-clamp-2"
                                    title={item.title}
                                >
                                    {item.title}
                                </div>
                            </div>

                            <div className="mt-3 pt-2.5 border-t border-white/20 flex items-center justify-between gap-2">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-white/85">
                                    VEND / SUPPLIER
                                </span>
                                <span className="px-2 py-0.5 rounded-md bg-white text-orange-600 text-xs font-mono font-black">
                                    {item.company || "—"}
                                </span>
                            </div>
                        </div>

                        {/* 2. Stock & Pricing Metrics (6-Tile Grid) */}
                        <div className="lg:col-span-5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 p-3 flex flex-col justify-between">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-[10px] font-black uppercase tracking-wider text-zinc-600 dark:text-zinc-400 flex items-center gap-1.5">
                                    <Layers className="w-3.5 h-3.5 text-orange-500" />
                                    Stock & Pricing Metrics
                                </span>
                                {totalStock < 0 && (
                                    <span className="inline-flex items-center gap-1 text-[9px] font-bold text-rose-600 dark:text-rose-400">
                                        <AlertTriangle className="w-3 h-3" /> Deficit
                                    </span>
                                )}
                            </div>

                            <div className="grid grid-cols-3 gap-2">
                                {/* Packing */}
                                <div className="rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-2.5 py-1.5">
                                    <div className="text-[9px] font-bold uppercase tracking-wider text-zinc-400">
                                        Packing
                                    </div>
                                    <div className="text-xs font-mono font-black text-zinc-900 dark:text-zinc-100 mt-0.5">
                                        {packing}{" "}
                                        <span className="text-[10px] font-sans font-semibold text-zinc-500">
                                            pc/box
                                        </span>
                                    </div>
                                </div>

                                {/* Stock Full */}
                                <div className="rounded-lg border border-orange-200/80 dark:border-orange-900/50 bg-orange-50/40 dark:bg-orange-950/20 px-2.5 py-1.5">
                                    <div className="text-[9px] font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400">
                                        Stock Full
                                    </div>
                                    <div className="text-xs font-mono font-black text-orange-600 dark:text-orange-400 mt-0.5">
                                        {stockFull}{" "}
                                        <span className="text-[10px] font-sans font-semibold text-zinc-500">
                                            full
                                        </span>
                                    </div>
                                </div>

                                {/* Stock Pcs */}
                                <div className="rounded-lg border border-orange-200/80 dark:border-orange-900/50 bg-orange-50/40 dark:bg-orange-950/20 px-2.5 py-1.5">
                                    <div className="text-[9px] font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400">
                                        Stock Pcs
                                    </div>
                                    <div className="text-xs font-mono font-black text-orange-600 dark:text-orange-400 mt-0.5">
                                        {stockPcs}{" "}
                                        <span className="text-[10px] font-sans font-semibold text-zinc-500">
                                            pcs
                                        </span>
                                    </div>
                                </div>

                                {/* Trade Rate */}
                                <div className="rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-2.5 py-1.5">
                                    <div className="text-[9px] font-bold uppercase tracking-wider text-zinc-400">
                                        Trade Rate
                                    </div>
                                    <div className="text-xs font-mono font-black text-zinc-900 dark:text-zinc-100 mt-0.5">
                                        <span className="text-[9px] font-sans text-zinc-400 mr-0.5">Rs</span>
                                        {formatAmount(tradeRate)}
                                    </div>
                                </div>

                                {/* Retail Rate */}
                                <div className="rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-2.5 py-1.5">
                                    <div className="text-[9px] font-bold uppercase tracking-wider text-zinc-400">
                                        Retail Rate
                                    </div>
                                    <div className="text-xs font-mono font-black text-zinc-900 dark:text-zinc-100 mt-0.5">
                                        <span className="text-[9px] font-sans text-zinc-400 mr-0.5">Rs</span>
                                        {formatAmount(retailRate)}
                                    </div>
                                </div>

                                {/* Avg Purchase */}
                                <div className="rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-2.5 py-1.5">
                                    <div className="text-[9px] font-bold uppercase tracking-wider text-zinc-400">
                                        Avg Purchase
                                    </div>
                                    <div className="text-xs font-mono font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
                                        {avgPurchase > 0 ? (
                                            <>
                                                <span className="text-[9px] font-sans text-zinc-400 mr-0.5">Rs</span>
                                                {formatAmount(avgPurchase)}
                                            </>
                                        ) : (
                                            <span className="text-[10px] font-sans text-amber-600">New</span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 3. Audit Pricing History */}
                        <div className="lg:col-span-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 p-3 flex flex-col justify-between">
                            <div className="flex items-center gap-1.5 mb-2">
                                <History className="w-3.5 h-3.5 text-orange-500" />
                                <span className="text-[10px] font-black uppercase tracking-wider text-orange-600 dark:text-orange-400">
                                    Audit Pricing History
                                </span>
                            </div>

                            <div className="rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-hidden divide-y divide-zinc-100 dark:divide-zinc-800 text-[11px]">
                                <div className="flex items-center justify-between px-2.5 py-1">
                                    <span className="text-[9px] font-bold uppercase text-zinc-500 flex items-center gap-1.5">
                                        <Calendar className="w-3 h-3 text-zinc-400" /> Date
                                    </span>
                                    <span className="font-bold text-zinc-800 dark:text-zinc-200">
                                        {hasLastPurchase
                                            ? formatSafeDate(item.last_purchase_date, "dd MMMM yyyy", "N/A")
                                            : "New Item"}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between px-2.5 py-1 gap-2">
                                    <span className="text-[9px] font-bold uppercase text-zinc-500 flex items-center gap-1.5 shrink-0">
                                        <Building2 className="w-3 h-3 text-zinc-400" /> Supplier
                                    </span>
                                    <span
                                        className="font-black uppercase text-orange-600 dark:text-orange-400 truncate max-w-[160px]"
                                        title={item.last_supplier_name || "N/A"}
                                    >
                                        {item.last_supplier_name || "N/A"}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between px-2.5 py-1">
                                    <span className="text-[9px] font-bold uppercase text-zinc-500 flex items-center gap-1.5">
                                        <Layers className="w-3 h-3 text-zinc-400" /> Last Qty
                                    </span>
                                    <span className="font-mono font-bold text-zinc-800 dark:text-zinc-200">
                                        {lastFull} Full / {lastPcs} Pcs
                                    </span>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => {
                                        if (lastRate > 0) onApplyRate?.(lastRate);
                                    }}
                                    disabled={lastRate <= 0}
                                    title={lastRate > 0 ? `Click to apply Last Rate (Rs ${formatAmount(lastRate)})` : undefined}
                                    className="w-full flex items-center justify-between px-2.5 py-1 bg-amber-50/70 dark:bg-amber-950/30 hover:bg-amber-100/70 dark:hover:bg-amber-950/50 transition-colors cursor-pointer disabled:cursor-default"
                                >
                                    <span className="text-[9px] font-black uppercase text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                                        <TrendingUp className="w-3 h-3" /> Last Rate
                                    </span>
                                    <span className="font-mono font-black text-amber-700 dark:text-amber-400">
                                        Rs {formatAmount(lastRate)}
                                    </span>
                                </button>

                                <div className="flex items-center justify-between px-2.5 py-1 bg-emerald-50/70 dark:bg-emerald-950/30">
                                    <span className="text-[9px] font-black uppercase text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                                        <ShieldCheck className="w-3 h-3" /> Total Spend
                                    </span>
                                    <span className="font-mono font-black text-emerald-700 dark:text-emerald-400">
                                        Rs {formatAmount(lastTotal)}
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
