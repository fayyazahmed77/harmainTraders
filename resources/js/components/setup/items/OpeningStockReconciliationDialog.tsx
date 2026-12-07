import React, { useState, useEffect } from "react";
import {
    Dialog,
    DialogContent,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
    CheckCircle2,
    AlertTriangle,
    ArrowDownRight,
    ArrowUpRight,
    Package,
    Scale,
    Sparkles,
    Loader2,
    DollarSign,
    Percent,
    BadgePercent,
    Tag,
} from "lucide-react";
import axios from "axios";

export interface ReconcileItem {
    id: number;
    code: string;
    title: string;
    company?: string;
    company_account?: { id: number; title: string };
    category?: { id: number; name: string };
    packing_qty: string | number;
    trade_price: string | number;
    retail?: string | number;
    retail_tp_diff?: string | number | null;
    discount?: string | number | null;
    pt2?: string | number | null;
    pt3?: string | number | null;
    pt4?: string | number | null;
    pt5?: string | number | null;
    pt6?: string | number | null;
    pt7?: string | number | null;
    scheme?: string | null;
    scheme2?: string | null;
    stock_1: string | number;
    stock_2: string | number;
    opening_stock_1?: number;
    opening_stock_2?: number;
    opening_total_pcs?: number;
    available_stock?: number;
    available_full?: number;
    available_pcs?: number;
    stock_breakdown?: string;
    purchase_pcs?: number;
    sale_pcs?: number;
    sale_return_pcs?: number;
    purchase_return_pcs?: number;
    net_movement_pcs?: number;
}

export type QuickEditTab = "stock" | "financial";

interface Props {
    item: ReconcileItem | null;
    open: boolean;
    initialTab?: QuickEditTab;
    onOpenChange: (open: boolean) => void;
    onSuccess: (updatedItem: ReconcileItem) => void;
}

const toInputStr = (v: string | number | null | undefined): string => {
    if (v === null || v === undefined) return "";
    return String(v);
};

const stripLeadingZeros = (val: string): string => {
    return val.replace(/^0+(?=\d)/, "");
};

const toNullableNumber = (val: string): number | null => {
    const trimmed = val.trim();
    if (trimmed === "") return null;
    const num = Number(trimmed);
    return Number.isNaN(num) ? null : num;
};

const TP_TIERS = [
    { key: "pt2", label: "T.P.2" },
    { key: "pt3", label: "T.P.3" },
    { key: "pt4", label: "T.P.4" },
    { key: "pt5", label: "T.P.5" },
    { key: "pt6", label: "T.P.6" },
    { key: "pt7", label: "T.P.7" },
] as const;

type TpTierKey = (typeof TP_TIERS)[number]["key"];

export function OpeningStockReconciliationDialog({
    item,
    open,
    initialTab = "stock",
    onOpenChange,
    onSuccess,
}: Props) {
    const [activeTab, setActiveTab] = useState<QuickEditTab>(initialTab);
    const [stock1, setStock1] = useState<number | string>(0);
    const [stock2, setStock2] = useState<number | string>(0);

    // Financial Matrix state
    const [tradePrice, setTradePrice] = useState<string>("");
    const [retail, setRetail] = useState<string>("");
    const [retailTpDiff, setRetailTpDiff] = useState<string>("");
    const [discount, setDiscount] = useState<string>("");
    const [tiers, setTiers] = useState<Record<TpTierKey, string>>({
        pt2: "",
        pt3: "",
        pt4: "",
        pt5: "",
        pt6: "",
        pt7: "",
    });
    const [scheme, setScheme] = useState<string>("");
    const [scheme2, setScheme2] = useState<string>("");
    const [saving, setSaving] = useState<boolean>(false);

    // Sync tab and form values whenever dialog opens or selected item changes
    useEffect(() => {
        if (open) {
            setActiveTab(initialTab);
        }
    }, [open, initialTab]);

    useEffect(() => {
        if (!item) return;

        const f = item.opening_stock_1 !== undefined ? Number(item.opening_stock_1) : Number(item.stock_1) || 0;
        const l = item.opening_stock_2 !== undefined ? Number(item.opening_stock_2) : Number(item.stock_2) || 0;
        setStock1(f);
        setStock2(l);

        const tpStr = toInputStr(item.trade_price);
        const retStr = toInputStr(item.retail);
        setTradePrice(tpStr);
        setRetail(retStr);

        if (item.retail_tp_diff !== null && item.retail_tp_diff !== undefined && String(item.retail_tp_diff) !== "") {
            setRetailTpDiff(toInputStr(item.retail_tp_diff));
        } else {
            const tpNum = Number(tpStr);
            const retNum = Number(retStr);
            if (!Number.isNaN(tpNum) && !Number.isNaN(retNum) && tpNum > 0) {
                setRetailTpDiff((((retNum - tpNum) / tpNum) * 100).toFixed(2));
            } else {
                setRetailTpDiff("");
            }
        }

        setDiscount(toInputStr(item.discount));
        setTiers({
            pt2: toInputStr(item.pt2),
            pt3: toInputStr(item.pt3),
            pt4: toInputStr(item.pt4),
            pt5: toInputStr(item.pt5),
            pt6: toInputStr(item.pt6),
            pt7: toInputStr(item.pt7),
        });
        setScheme(toInputStr(item.scheme));
        setScheme2(toInputStr(item.scheme2));
    }, [item]);

    if (!item) return null;

    const packing = Math.max(1, Number(item.packing_qty) || 1);

    const recalculateTpDiff = (nextTp: string, nextRetail: string) => {
        const tpNum = Number(nextTp);
        const retNum = Number(nextRetail);
        if (nextTp !== "" && nextRetail !== "" && !Number.isNaN(tpNum) && !Number.isNaN(retNum) && tpNum !== 0) {
            setRetailTpDiff((((retNum - tpNum) / tpNum) * 100).toFixed(2));
        } else if (nextTp === "" || nextRetail === "") {
            setRetailTpDiff("");
        }
    };

    const handleTradePriceChange = (raw: string) => {
        const val = stripLeadingZeros(raw);
        setTradePrice(val);
        recalculateTpDiff(val, retail);
    };

    const handleRetailChange = (raw: string) => {
        const val = stripLeadingZeros(raw);
        setRetail(val);
        recalculateTpDiff(tradePrice, val);
    };

    const handleTierChange = (key: TpTierKey, raw: string) => {
        setTiers((prev) => ({ ...prev, [key]: stripLeadingZeros(raw) }));
    };

    // Handle stock input change: automatically replace leading zeros
    const handleStock1Change = (val: string) => {
        if (val === "") {
            setStock1("");
            return;
        }
        const cleaned = stripLeadingZeros(val);
        const num = Math.max(0, parseInt(cleaned, 10));
        setStock1(isNaN(num) ? "" : num);
    };

    const handleStock2Change = (val: string) => {
        if (val === "") {
            setStock2("");
            return;
        }
        const cleaned = stripLeadingZeros(val);
        const num = Math.max(0, parseInt(cleaned, 10));
        setStock2(isNaN(num) ? "" : num);
    };

    // Ledger movements
    const purchasePcs = Number(item.purchase_pcs || 0);
    const saleReturnPcs = Number(item.sale_return_pcs || 0);
    const totalInflow = purchasePcs + saleReturnPcs;

    const salePcs = Number(item.sale_pcs || 0);
    const purchaseReturnPcs = Number(item.purchase_return_pcs || 0);
    const totalOutflow = salePcs + purchaseReturnPcs;

    const netMovement = totalInflow - totalOutflow;

    // Parsed numerical values for calculation
    const parsedStock1 = stock1 === "" ? 0 : Number(stock1);
    const parsedStock2 = stock2 === "" ? 0 : Number(stock2);

    // Live calculations based on current inputs
    const totalOpeningPcs = (Math.max(0, parsedStock1) * packing) + Math.max(0, parsedStock2);
    const liveAvailablePcs = totalOpeningPcs + netMovement;

    // Available carton breakdown
    const isNegative = liveAvailablePcs < 0;
    const absAvail = Math.abs(liveAvailablePcs);
    const availFull = Math.floor(absAvail / packing) * (isNegative ? -1 : 1);
    const availLoose = (absAvail % packing) * (isNegative ? -1 : 1);

    const isReconciled = liveAvailablePcs >= 0;

    // Auto-calculate minimum opening stock needed to break even (0 available)
    const handleAutoFillBreakEven = () => {
        if (netMovement >= 0) {
            setStock1(0);
            setStock2(0);
            return;
        }
        const neededPcs = Math.abs(netMovement);
        const neededFull = Math.floor(neededPcs / packing);
        const neededLoose = neededPcs % packing;
        setStock1(neededFull);
        setStock2(neededLoose);
        toast.info(`Adjusted opening stock to break-even baseline: ${neededFull} Full, ${neededLoose} Pcs.`);
    };

    const handleSave = async () => {
        const finalStock1 = stock1 === "" ? 0 : Number(stock1);
        const finalStock2 = stock2 === "" ? 0 : Number(stock2);

        if (finalStock1 < 0 || finalStock2 < 0) {
            setActiveTab("stock");
            toast.error("Opening stock cannot be negative.");
            return;
        }

        const parsedTradePrice = Number(tradePrice);
        const parsedRetail = Number(retail);
        if (tradePrice.trim() === "" || Number.isNaN(parsedTradePrice) || parsedTradePrice < 0) {
            setActiveTab("financial");
            toast.error("Trade Price is required and must be a valid non-negative number.");
            return;
        }
        if (retail.trim() === "" || Number.isNaN(parsedRetail) || parsedRetail < 0) {
            setActiveTab("financial");
            toast.error("Retail Price is required and must be a valid non-negative number.");
            return;
        }

        setSaving(true);
        try {
            const response = await axios.patch(`/items/${item.id}/opening-stock`, {
                stock_1: finalStock1,
                stock_2: finalStock2,
                trade_price: parsedTradePrice,
                retail: parsedRetail,
                retail_tp_diff: toNullableNumber(retailTpDiff),
                discount: toNullableNumber(discount),
                pt2: toNullableNumber(tiers.pt2),
                pt3: toNullableNumber(tiers.pt3),
                pt4: toNullableNumber(tiers.pt4),
                pt5: toNullableNumber(tiers.pt5),
                pt6: toNullableNumber(tiers.pt6),
                pt7: toNullableNumber(tiers.pt7),
                scheme: scheme.trim() === "" ? null : scheme.trim(),
                scheme2: scheme2.trim() === "" ? null : scheme2.trim(),
            });

            if (response.data && response.data.success) {
                toast.success(
                    activeTab === "financial"
                        ? `Pricing & item details updated for ${item.title}.`
                        : isReconciled
                            ? `Saved! Item is 100% Reconciled.`
                            : `Item updated successfully.`
                );
                onSuccess(response.data.item);
                onOpenChange(false);
            }
        } catch (error: any) {
            const msg = error.response?.data?.message || "Failed to update item.";
            toast.error(msg);
        } finally {
            setSaving(false);
        }
    };

    const numericTp = Number(tradePrice);
    const hasValidTp = tradePrice.trim() !== "" && !Number.isNaN(numericTp);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-xl p-0 overflow-hidden border-zinc-200 dark:border-zinc-800 shadow-2xl max-h-[92vh] flex flex-col">
                {/* Header with Title and Tags */}
                <div className="bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent dark:from-amber-500/20 dark:via-zinc-900 dark:to-zinc-900 px-6 pt-5 pb-4 border-b border-zinc-100 dark:border-zinc-800 shrink-0">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <span className="text-xs font-mono font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                                {item.code || "ITEM"}
                            </span>
                            <DialogTitle className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-1">
                                {item.title}
                            </DialogTitle>
                            <DialogDescription className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                                {activeTab === "financial"
                                    ? "Update Trade Price, Retail, T.P tiers (TP2–TP7), Discount, and Schemes."
                                    : "Reconcile baseline opening stock against ledger transaction history."}
                            </DialogDescription>
                        </div>
                        <Badge variant="outline" className="border-amber-500/30 text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 shrink-0 font-medium text-xs">
                            Packing: {packing} Pcs / Carton
                        </Badge>
                    </div>

                    {/* Tab Switcher */}
                    <div className="mt-4 grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-zinc-100/90 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800">
                        <button
                            type="button"
                            onClick={() => setActiveTab("stock")}
                            className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                activeTab === "stock"
                                    ? "bg-white dark:bg-zinc-800 text-amber-700 dark:text-amber-400 shadow-sm border border-zinc-200/80 dark:border-zinc-700"
                                    : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200"
                            }`}
                        >
                            <Package className="w-3.5 h-3.5" />
                            Opening Stock
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab("financial")}
                            className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                activeTab === "financial"
                                    ? "bg-white dark:bg-zinc-800 text-emerald-700 dark:text-emerald-400 shadow-sm border border-zinc-200/80 dark:border-zinc-700"
                                    : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200"
                            }`}
                        >
                            <DollarSign className="w-3.5 h-3.5" />
                            Financial Matrix
                        </button>
                    </div>
                </div>

                {/* Scrollable Body */}
                <div className="p-6 space-y-5 overflow-y-auto flex-1">
                    {activeTab === "stock" ? (
                        <>
                            {/* 1. Transaction Ledger Summary */}
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
                                        Ledger Transaction History
                                    </span>
                                    <span className="text-[11px] text-zinc-400">Since inception</span>
                                </div>
                                <div className="grid grid-cols-3 gap-3">
                                    {/* Inflow */}
                                    <div className="p-3 rounded-lg border border-emerald-200/80 bg-emerald-50/50 dark:bg-emerald-950/20 dark:border-emerald-800/40">
                                        <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 text-xs font-medium mb-1">
                                            <ArrowDownRight className="w-3.5 h-3.5" /> Total Inflow
                                        </div>
                                        <div className="text-base font-bold text-emerald-900 dark:text-emerald-200">
                                            +{totalInflow.toLocaleString()}{" "}
                                            <span className="text-[11px] font-normal text-emerald-600 dark:text-emerald-400">pcs</span>
                                        </div>
                                        <div className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                                            Pur: {purchasePcs} | Ret: {saleReturnPcs}
                                        </div>
                                    </div>

                                    {/* Outflow */}
                                    <div className="p-3 rounded-lg border border-rose-200/80 bg-rose-50/50 dark:bg-rose-950/20 dark:border-rose-800/40">
                                        <div className="flex items-center gap-1.5 text-rose-700 dark:text-rose-400 text-xs font-medium mb-1">
                                            <ArrowUpRight className="w-3.5 h-3.5" /> Total Outflow
                                        </div>
                                        <div className="text-base font-bold text-rose-900 dark:text-rose-200">
                                            -{totalOutflow.toLocaleString()}{" "}
                                            <span className="text-[11px] font-normal text-rose-600 dark:text-rose-400">pcs</span>
                                        </div>
                                        <div className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                                            Sales: {salePcs} | Ret: {purchaseReturnPcs}
                                        </div>
                                    </div>

                                    {/* Net Movement */}
                                    <div className="p-3 rounded-lg border border-zinc-200 bg-zinc-50 dark:bg-zinc-900 dark:border-zinc-800">
                                        <div className="flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300 text-xs font-medium mb-1">
                                            <Scale className="w-3.5 h-3.5" /> Net Impact
                                        </div>
                                        <div className={`text-base font-bold ${netMovement >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                                            {netMovement > 0 ? `+${netMovement.toLocaleString()}` : netMovement.toLocaleString()}{" "}
                                            <span className="text-[11px] font-normal text-zinc-500">pcs</span>
                                        </div>
                                        <div className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                                            Movement balance
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* 2. Opening Stock Input Section */}
                            <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 space-y-3">
                                <div className="flex items-center justify-between">
                                    <Label className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 uppercase tracking-wider flex items-center gap-1.5">
                                        <Package className="w-3.5 h-3.5 text-amber-500" />
                                        Opening Stock Baseline
                                    </Label>
                                    {netMovement < 0 && !isReconciled && (
                                        <button
                                            type="button"
                                            onClick={handleAutoFillBreakEven}
                                            className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:text-amber-700 flex items-center gap-1 transition-colors"
                                        >
                                            <Sparkles className="w-3 h-3" /> Auto-fill break even
                                        </button>
                                    )}
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <Label htmlFor="stock1" className="text-xs text-zinc-600 dark:text-zinc-400">
                                            Full Cartons ({packing} pcs/carton)
                                        </Label>
                                        <Input
                                            id="stock1"
                                            type="number"
                                            min={0}
                                            value={stock1}
                                            onFocus={(e) => e.target.select()}
                                            onChange={(e) => handleStock1Change(e.target.value)}
                                            className="mt-1 font-semibold text-base"
                                            placeholder="0"
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="stock2" className="text-xs text-zinc-600 dark:text-zinc-400">
                                            Loose Pieces
                                        </Label>
                                        <Input
                                            id="stock2"
                                            type="number"
                                            min={0}
                                            value={stock2}
                                            onFocus={(e) => e.target.select()}
                                            onChange={(e) => handleStock2Change(e.target.value)}
                                            className="mt-1 font-semibold text-base"
                                            placeholder="0"
                                        />
                                    </div>
                                </div>

                                <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 pt-1 border-t border-zinc-200/60 dark:border-zinc-800/60">
                                    <span>Total Opening Units:</span>
                                    <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                                        ({parsedStock1} × {packing}) + {parsedStock2} = <span className="font-mono text-amber-600 dark:text-amber-400 font-bold">{totalOpeningPcs.toLocaleString()}</span> pcs
                                    </span>
                                </div>
                            </div>

                            {/* 3. Live Reconciliation Banner */}
                            <div className={`p-4 rounded-xl border transition-all ${
                                isReconciled
                                    ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800/60"
                                    : "bg-rose-50 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800/60"
                            }`}>
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-start gap-2.5">
                                        {isReconciled ? (
                                            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                                        ) : (
                                            <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                                        )}
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className={`text-sm font-bold ${
                                                    isReconciled ? "text-emerald-800 dark:text-emerald-200" : "text-rose-800 dark:text-rose-200"
                                                }`}>
                                                    {isReconciled ? "100% Reconciled" : "Stock Deficit"}
                                                </span>
                                                <Badge className={`text-[10px] font-bold uppercase tracking-wider border ${
                                                    isReconciled
                                                        ? "bg-emerald-600 text-white hover:bg-emerald-700"
                                                        : "bg-rose-600 text-white hover:bg-rose-700"
                                                }`}>
                                                    {isReconciled ? "Balanced" : "Negative Balance"}
                                                </Badge>
                                            </div>
                                            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
                                                {isReconciled
                                                    ? "Opening stock baseline successfully backs all historical transaction activity."
                                                    : `Total sales exceed available inventory by ${Math.abs(liveAvailablePcs)} pieces. Increase opening stock.`}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="text-right shrink-0">
                                        <div className="text-[10px] uppercase font-bold text-zinc-500">Live Available</div>
                                        <div className={`text-lg font-mono font-extrabold ${
                                            isReconciled ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300"
                                        }`}>
                                            {availFull}F | {availLoose}P
                                        </div>
                                        <div className="text-[10px] text-zinc-500 font-medium">
                                            Total: {liveAvailablePcs.toLocaleString()} pcs
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </>
                    ) : (
                        /* FINANCIAL MATRIX TAB */
                        <div className="space-y-4">
                            <div className="flex items-center gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-2.5">
                                <DollarSign size={15} className="text-emerald-500" />
                                <h3 className="text-xs font-black uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                                    Financial Matrix
                                </h3>
                            </div>

                            {/* Core Pricing Row 1 */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <Label htmlFor="fm-trade-price" className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                                        <DollarSign className="w-3 h-3 text-zinc-400" />
                                        Trade Price <span className="text-rose-500">*</span>
                                    </Label>
                                    <Input
                                        id="fm-trade-price"
                                        type="number"
                                        step="any"
                                        min={0}
                                        value={tradePrice}
                                        onFocus={(e) => e.target.select()}
                                        onChange={(e) => handleTradePriceChange(e.target.value)}
                                        placeholder="0.00"
                                        className="font-mono text-sm bg-zinc-50 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700"
                                    />
                                </div>

                                <div className="space-y-1">
                                    <Label htmlFor="fm-retail" className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                                        <DollarSign className="w-3 h-3 text-zinc-400" />
                                        Retail <span className="text-rose-500">*</span>
                                    </Label>
                                    <Input
                                        id="fm-retail"
                                        type="number"
                                        step="any"
                                        min={0}
                                        value={retail}
                                        onFocus={(e) => e.target.select()}
                                        onChange={(e) => handleRetailChange(e.target.value)}
                                        placeholder="0.00"
                                        className="font-mono text-sm bg-zinc-50 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700"
                                    />
                                </div>
                            </div>

                            {/* Core Pricing Row 2 */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <Label htmlFor="fm-tp-diff" className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                                        <Percent className="w-3 h-3 text-zinc-400" />
                                        T.P Diff %
                                    </Label>
                                    <Input
                                        id="fm-tp-diff"
                                        type="number"
                                        step="any"
                                        value={retailTpDiff}
                                        onFocus={(e) => e.target.select()}
                                        onChange={(e) => setRetailTpDiff(stripLeadingZeros(e.target.value))}
                                        placeholder="Auto or Manual %"
                                        className="font-mono text-sm bg-orange-50/50 dark:bg-orange-500/5 text-orange-600 border-orange-200 dark:border-orange-500/30"
                                    />
                                </div>

                                <div className="space-y-1">
                                    <Label htmlFor="fm-discount" className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                                        <BadgePercent className="w-3 h-3 text-zinc-400" />
                                        Discount
                                    </Label>
                                    <Input
                                        id="fm-discount"
                                        type="number"
                                        step="any"
                                        value={discount}
                                        onFocus={(e) => e.target.select()}
                                        onChange={(e) => setDiscount(stripLeadingZeros(e.target.value))}
                                        placeholder="0.00"
                                        className="font-mono text-sm bg-zinc-50 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700"
                                    />
                                </div>
                            </div>

                            {/* Advanced Pricing Tiers */}
                            <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-3">
                                <div className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                                    Advanced Pricing Tiers (TP1 - TP6)
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    {TP_TIERS.map(({ key, label }) => {
                                        const tierVal = tiers[key];
                                        const tierNum = Number(tierVal);
                                        const showComputed = hasValidTp && tierVal.trim() !== "" && !Number.isNaN(tierNum);
                                        return (
                                            <div key={key} className="space-y-1">
                                                <Label htmlFor={`fm-${key}`} className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                                                    <Percent className="w-3 h-3 text-zinc-400" />
                                                    {label}
                                                </Label>
                                                <Input
                                                    id={`fm-${key}`}
                                                    type="number"
                                                    step="any"
                                                    placeholder="%"
                                                    value={tierVal}
                                                    onFocus={(e) => e.target.select()}
                                                    onChange={(e) => handleTierChange(key, e.target.value)}
                                                    className="h-8 text-xs font-mono bg-zinc-50 dark:bg-zinc-800"
                                                />
                                                {showComputed && (
                                                    <div className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                                                        Rs {(numericTp * (1 + tierNum / 100)).toFixed(2)}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}

                                    {/* Scheme & Scheme 2 */}
                                    <div className="space-y-1">
                                        <Label htmlFor="fm-scheme" className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                                            <Tag className="w-3 h-3 text-zinc-400" />
                                            Scheme
                                        </Label>
                                        <Input
                                            id="fm-scheme"
                                            value={scheme}
                                            onChange={(e) => setScheme(e.target.value)}
                                            placeholder="On 3 Full TP 2000"
                                            className="h-8 text-xs font-bold bg-zinc-50 dark:bg-zinc-800"
                                        />
                                    </div>

                                    <div className="space-y-1">
                                        <Label htmlFor="fm-scheme2" className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                                            <Tag className="w-3 h-3 text-zinc-400" />
                                            Scheme 2
                                        </Label>
                                        <Input
                                            id="fm-scheme2"
                                            value={scheme2}
                                            onChange={(e) => setScheme2(e.target.value)}
                                            placeholder="Market Offer Scheme"
                                            className="h-8 text-xs font-bold bg-zinc-50 dark:bg-zinc-800"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <DialogFooter className="p-4 bg-zinc-50 dark:bg-zinc-900 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between sm:justify-between shrink-0">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={saving}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        onClick={handleSave}
                        disabled={saving}
                        className={`font-semibold ${
                            activeTab === "financial" || isReconciled
                                ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                                : "bg-amber-600 hover:bg-amber-700 text-white"
                        }`}
                    >
                        {saving ? (
                            <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...
                            </>
                        ) : (
                            <>
                                <CheckCircle2 className="w-4 h-4 mr-1.5" />
                                {activeTab === "financial"
                                    ? "Confirm & Save Pricing"
                                    : isReconciled
                                        ? "Confirm & Save (100% Reconciled)"
                                        : "Save Changes"}
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
