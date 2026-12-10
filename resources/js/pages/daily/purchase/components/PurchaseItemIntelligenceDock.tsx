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
                    {/* Ultra-Compact Top Strip with Hide Toggle */}
                    <div className="flex items-center justify-between gap-2 px-3 py-1 bg-orange-50/60 dark:bg-orange-950/20 border-b border-zinc-200/80 dark:border-zinc-800">
                        <div className="flex items-center gap-2 min-w-0">
                            <span className="h-1.5 w-1.5 rounded-full bg-orange-500 shrink-0" />
                            <span className="text-[9px] font-black uppercase tracking-widest text-zinc-500 shrink-0">
                                Purchase Item Intelligence
                            </span>
                            {totalStock < 0 && (
                                <span className="inline-flex items-center gap-1 text-[9px] font-bold text-rose-600 dark:text-rose-400">
                                    <AlertTriangle className="w-2.5 h-2.5" /> Deficit ({totalStock})
                                </span>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            title="Hide item intelligence panel"
                            className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 px-1.5 py-0.5 rounded hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
                        >
                            <span>Hide</span>
                            <ChevronDown className="w-3 h-3" />
                        </button>
                    </div>

                    {/* Compact 12-Col Horizontal Layout (~half height, matching Sales dock) */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 px-2.5 py-2 items-stretch">
                        {/* 1. Compact Orange Item Hero Card */}
                        <div className="lg:col-span-2 rounded-lg bg-gradient-to-br from-orange-500 to-orange-600 text-white p-2 shadow-xs flex flex-col justify-between gap-1">
                            <div className="flex items-center justify-between gap-1">
                                <span className="px-1.5 py-0.25 rounded bg-white/20 text-[9px] font-mono font-bold shrink-0">
                                    #{item.id}
                                </span>
                                <span
                                    className={cn(
                                        "inline-flex items-center gap-1 px-1.5 py-0.25 rounded-full text-[8px] font-black uppercase tracking-tight truncate",
                                        totalStock < 0
                                            ? "bg-rose-900/50 text-rose-100"
                                            : "bg-white/20 text-white"
                                    )}
                                >
                                    <span
                                        className={cn(
                                            "w-1 h-1 rounded-full shrink-0",
                                            totalStock < 0 ? "bg-rose-300" : "bg-white"
                                        )}
                                    />
                                    {totalStock} IN STOCK
                                </span>
                            </div>
                            <div
                                className="text-[11px] font-black uppercase tracking-tight leading-tight truncate"
                                title={item.title}
                            >
                                {item.title}
                            </div>
                            <div className="pt-1 border-t border-white/20 flex items-center justify-between gap-1">
                                <span className="text-[8px] font-bold uppercase tracking-wider text-white/85 truncate">
                                    VEND / SUPP
                                </span>
                                <span className="px-1.5 py-0.25 rounded bg-white text-orange-600 text-[10px] font-mono font-black shrink-0">
                                    {item.company || "—"}
                                </span>
                            </div>
                        </div>

                        {/* 2. Stock & Pricing Metrics (Compact 3x2 Inline Grid) */}
                        <div className="lg:col-span-5 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-2 flex flex-col gap-1.5">
                            <div className="flex items-center justify-between gap-1">
                                <span className="text-[9px] font-black uppercase tracking-wider text-zinc-500 flex items-center gap-1">
                                    <Layers className="w-3 h-3 text-orange-500 shrink-0" />
                                    Stock & Pricing Metrics
                                </span>
                            </div>

                            <div className="grid grid-cols-3 gap-1 flex-1">
                                <div className="rounded-md border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-2 py-1 flex items-center justify-between gap-1 min-w-0">
                                    <span className="text-[8px] font-bold uppercase text-zinc-700 shrink-0">Pack</span>
                                    <span className="text-[10px] font-mono font-black text-zinc-900 dark:text-zinc-100 truncate">
                                        {packing}/box
                                    </span>
                                </div>

                                <div className="rounded-md border border-orange-200/80 dark:border-orange-900/50 bg-orange-50/40 dark:bg-orange-950/20 px-2 py-1 flex items-center justify-between gap-1 min-w-0">
                                    <span className="text-[8px] font-bold uppercase text-orange-600 dark:text-orange-400 shrink-0">Full</span>
                                    <span className="text-[10px] font-mono font-black text-orange-600 dark:text-orange-400 truncate">
                                        {stockFull}
                                    </span>
                                </div>

                                <div className="rounded-md border border-orange-200/80 dark:border-orange-900/50 bg-orange-50/40 dark:bg-orange-950/20 px-2 py-1 flex items-center justify-between gap-1 min-w-0">
                                    <span className="text-[8px] font-bold uppercase text-orange-600 dark:text-orange-400 shrink-0">Pcs</span>
                                    <span className="text-[10px] font-mono font-black text-orange-600 dark:text-orange-400 truncate">
                                        {stockPcs}
                                    </span>
                                </div>

                                <div className="rounded-md border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-2 py-1 flex items-center justify-between gap-1 min-w-0">
                                    <span className="text-[8px] font-bold uppercase text-zinc-700 shrink-0">Trade</span>
                                    <span className="text-[10px] font-mono font-black text-zinc-900 dark:text-zinc-100 truncate">
                                        {formatAmount(tradeRate)}
                                    </span>
                                </div>

                                <div className="rounded-md border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-2 py-1 flex items-center justify-between gap-1 min-w-0">
                                    <span className="text-[8px] font-bold uppercase text-zinc-700 shrink-0">Retail</span>
                                    <span className="text-[10px] font-mono font-black text-zinc-900 dark:text-zinc-100 truncate">
                                        {formatAmount(retailRate)}
                                    </span>
                                </div>

                                <div className="rounded-md border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-2 py-1 flex items-center justify-between gap-1 min-w-0">
                                    <span className="text-[8px] font-bold uppercase text-zinc-700 shrink-0">Avg Pur</span>
                                    <span className="text-[10px] font-mono font-black text-emerald-600 dark:text-emerald-400 truncate">
                                        {avgPurchase > 0 ? formatAmount(avgPurchase) : "New"}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* 3. Audit Pricing History (Compact 2-Row Grid) */}
                        <div className="lg:col-span-5 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-2 flex flex-col gap-1.5">
                            <div className="flex items-center gap-1">
                                <History className="w-3 h-3 text-orange-500 shrink-0" />
                                <span className="text-[9px] font-black uppercase tracking-wider text-orange-600 dark:text-orange-400">
                                    Audit Pricing History
                                </span>
                            </div>

                            <div className="flex flex-col gap-1 flex-1">
                                {/* Top Row: Date, Qty, Supplier */}
                                <div className="grid grid-cols-3 gap-1">
                                    <div className="rounded-md border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-2 py-1 flex items-center justify-between gap-1 min-w-0">
                                        <span className="text-[8px] font-bold uppercase text-zinc-700 flex items-center gap-0.5 shrink-0">
                                            <Calendar className="w-2.5 h-2.5" /> Date
                                        </span>
                                        <span className="text-[10px] font-bold text-zinc-800 dark:text-zinc-200 truncate">
                                            {hasLastPurchase
                                                ? formatSafeDate(item.last_purchase_date, "dd MMM yy", "N/A")
                                                : "New"}
                                        </span>
                                    </div>

                                    <div className="rounded-md border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-2 py-1 flex items-center justify-between gap-1 min-w-0">
                                        <span className="text-[8px] font-bold uppercase text-zinc-700 shrink-0">Qty</span>
                                        <span className="text-[10px] font-mono font-bold text-zinc-800 dark:text-zinc-200 truncate">
                                            {lastFull}F / {lastPcs}P
                                        </span>
                                    </div>

                                    <div className="rounded-md border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-2 py-1 flex items-center justify-between gap-1 min-w-0">
                                        <span className="text-[8px] font-bold uppercase text-zinc-700 flex items-center gap-0.5 shrink-0">
                                            <Building2 className="w-2.5 h-2.5" />
                                        </span>
                                        <span
                                            className="text-[10px] font-black uppercase text-orange-600 dark:text-orange-400 truncate"
                                            title={item.last_supplier_name || "N/A"}
                                        >
                                            {item.last_supplier_name || "N/A"}
                                        </span>
                                    </div>
                                </div>

                                {/* Bottom Row: Last Rate (clickable) & Total Spend */}
                                <div className="grid grid-cols-2 gap-1">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (lastRate > 0) onApplyRate?.(lastRate);
                                        }}
                                        disabled={lastRate <= 0}
                                        title={lastRate > 0 ? `Click to apply Last Rate (Rs ${formatAmount(lastRate)})` : undefined}
                                        className="rounded-md border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/30 hover:bg-amber-100/70 dark:hover:bg-amber-950/50 px-2 py-1 flex items-center justify-between gap-1 transition-colors cursor-pointer disabled:cursor-default min-w-0"
                                    >
                                        <span className="text-[8px] font-black uppercase text-amber-700 dark:text-amber-400 flex items-center gap-1 shrink-0">
                                            <TrendingUp className="w-2.5 h-2.5" /> Last Rate
                                        </span>
                                        <span className="text-[10px] font-mono font-black text-amber-700 dark:text-amber-400 truncate">
                                            Rs {formatAmount(lastRate)}
                                        </span>
                                    </button>

                                    <div className="rounded-md border border-emerald-200/80 dark:border-emerald-900/50 bg-emerald-50/70 dark:bg-emerald-950/30 px-2 py-1 flex items-center justify-between gap-1 min-w-0">
                                        <span className="text-[8px] font-black uppercase text-emerald-700 dark:text-emerald-400 flex items-center gap-1 shrink-0">
                                            <ShieldCheck className="w-2.5 h-2.5" /> Total Spend
                                        </span>
                                        <span className="text-[10px] font-mono font-black text-emerald-700 dark:text-emerald-400 truncate">
                                            Rs {formatAmount(lastTotal)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};
