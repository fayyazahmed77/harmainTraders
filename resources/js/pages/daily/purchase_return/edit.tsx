// purchase_return/edit.tsx
import React, { useState, useMemo, useEffect, useRef } from "react";
import { router } from "@inertiajs/react";
import { SuccessDialog } from "./components/SuccessDialog";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { BreadcrumbItem } from "@/types";
import {
    Trash2, Plus, Minus, CalendarIcon, RotateCcw, FileText, ShieldCheck, History, Tags,
    Search, ChevronRight, Hash, User as UserIcon,
    ArrowRightLeft, BadgePercent, Calculator, Package, Info, CheckCircle2,
    ArrowDownToLine, Database, Clock, Banknote, Building2
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
    Dialog,
    DialogContent,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
    SmartAccountDialog,
    SmartAccountTrigger,
    SmartAccount,
} from "@/components/SmartAccountSelect";
import { useInvoiceRowNavigation } from "@/hooks/useInvoiceRowNavigation";
import {
    scheduleVisibleFocus,
    handleTabJump,
} from "@/hooks/useAutoFocusFlow";

// ───────────────────────────────────────────
const breadcrumbs: BreadcrumbItem[] = [
    { title: "Dashboard", href: "/" },
    { title: "Purchase Return", href: "/purchase-return" },
    { title: "Edit Return", href: "#" },
];

// Style Constants
const PREMIUM_ROUNDING = "rounded-xl";
const PREMIUM_ROUNDING_MD = "rounded-md";
const MONO_FONT = "font-mono tracking-tighter";

const SIGNAL_ORANGE = "bg-orange-500 hover:bg-orange-600 text-white shadow-lg shadow-orange-500/20";
const ACCENT_GRADIENT = "bg-gradient-to-r from-orange-500 to-rose-500";
const CARD_BASE = "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-md shadow-zinc-200/50 dark:shadow-none";
const PREMIUM_GRADIENT = "bg-gradient-to-r from-orange-500 to-rose-500";
const t = {
    gradient: "bg-gradient-to-r from-orange-500 to-rose-500",
    text: "text-orange-600 dark:text-orange-400",
    textDark: "text-orange-500",
    borderLight: "border-orange-500/30",
};
// ───────────────────────────────────────────
// Types
// ───────────────────────────────────────────
interface RowData {
    id: number;
    item_id: number | null;
    item_title: string;
    full: number;
    pcs: number;
    sold_full: number;
    sold_pcs: number;
    rate: number;
    discPercent: number;
    discReadOnly?: boolean;
    amount: number;
    packing: number;
    bonus_full: number;
    bonus_pcs: number;
    current_stock?: number;
    original_return_pcs?: number;
    purchase_date?: string;
    purchase_invoice?: string;
    tp?: number;
    supplier_name?: string;
}

interface Account {
    id: number;
    title: string;
    saleman_id?: number;
}

interface Invoice {
    id: number;
    invoice: string;
    date: string;
    net_total: number;
    remaining_amount: number;
    status: string;
}

interface PurchaseReturn {
    id: number;
    invoice: string;
    date: string;
    original_invoice: string;
    supplier_id: number;
    salesman_id: number;
    firm_id?: number | null;
    gross_total: number;
    discount_total: number;
    net_total: number;
    items: any[];
    remarks?: string;
}

interface Props {
    returnData: PurchaseReturn;
    accounts: Account[];
    salemans: { id: number; name: string }[];
    firms: { id: number; name: string; defult: boolean }[];
}

const toNum = (v: any) => { const n = Number(v); return isNaN(n) ? 0 : n; };

const fmtBalance = (val: number | null, isSupplier = false) => {
    if (val === null) return "Rs 0";
    const absVal = Math.abs(val);
    if (absVal === 0) return "Rs 0";
    if (isSupplier) {
        return `Rs ${absVal.toLocaleString()} ${val > 0 ? "CR" : "DR"}`;
    } else {
        return `Rs ${absVal.toLocaleString()} ${val > 0 ? "DR" : "CR"}`;
    }
};

const fmtDate = (d: string) => {
    if (!d) return "";
    const dt = new Date(d);
    return dt.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

const ItemDetailCard = ({ row }: { row: RowData }) => {
    const packing = row.packing > 0 ? row.packing : 1;
    const mainReturnPcs = (row.full || 0) * packing + (row.pcs || 0);
    const bonusReturnPcs = (row.bonus_full || 0) * packing + (row.bonus_pcs || 0);
    const totalReturnPcs = mainReturnPcs + bonusReturnPcs;
    const currentStockPcs = toNum(row.current_stock);
    const origReturnPcs = toNum(row.original_return_pcs);
    // Effective on-hand stock before this return transaction was committed:
    const effectiveStock = currentStockPcs + origReturnPcs;
    const updatedStock = effectiveStock - totalReturnPcs;
    const isExceeded = updatedStock < 0;

    const curFull = Math.floor(currentStockPcs / packing);
    const curPcs = currentStockPcs % packing;

    return (
        <Card className={`p-0 ${CARD_BASE} ${PREMIUM_ROUNDING_MD} overflow-hidden relative group hover:border-orange-500/50 transition-all border-l-4 border-l-orange-500 w-full shadow-lg shadow-black/5`}>
            <div className="flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-zinc-100 dark:divide-zinc-800">
                {/* Sec 1: Identity & Traceability */}
                <div className="p-4 flex-1 min-w-[260px] relative overflow-hidden group/id">
                    <div className="absolute -right-4 -top-4 opacity-[0.03] dark:opacity-[0.07] group-hover/id:scale-110 transition-transform duration-700">
                        <ShieldCheck size={96} />
                    </div>
                    <div className="relative z-10 flex flex-col h-full justify-between">
                        <div>
                            <div className="flex items-center gap-2 mb-1.5 text-zinc-400">
                                <Hash size={10} className="text-orange-500 shadow-sm" />
                                <span className="text-[10px] font-black uppercase tracking-[0.2em] leading-none">Registry Identity</span>
                            </div>
                            <span className="text-sm font-black text-zinc-900 dark:text-white uppercase tracking-tighter leading-tight block truncate">
                                {row.item_title}
                            </span>
                        </div>
                        <div className="mt-3">
                            <span className="bg-orange-500 text-white text-[9px] font-black px-2 py-0.5 rounded uppercase flex items-center w-fit gap-1 shadow-sm">
                                <History size={10} />
                                INV: {row.purchase_invoice}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Sec 2: Historical Context */}
                <div className="p-4 flex-1 min-w-[220px] bg-zinc-50/30 dark:bg-zinc-900/10">
                    <div className="flex flex-col h-full justify-between gap-4">
                        <div className="space-y-1.5">
                            <div className="flex items-center gap-2 text-zinc-400">
                                <CalendarIcon size={10} />
                                <div className="text-[9px] font-black uppercase tracking-widest">Transaction Date</div>
                            </div>
                            <div className="text-sm font-black text-zinc-800 dark:text-zinc-200 font-mono italic">
                                {fmtDate(row.purchase_date || "")}
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <div className="flex items-center gap-2 text-zinc-400">
                                <UserIcon size={10} />
                                <div className="text-[9px] font-black uppercase tracking-widest">Supplier</div>
                            </div>
                            <div className="text-xs font-black text-zinc-700 dark:text-zinc-300 truncate tracking-tight uppercase">
                                {row.supplier_name}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Sec 3: Tactical Delta */}
                <div className="p-4 flex-1 min-w-[220px]">
                    <div className="flex flex-col h-full justify-between gap-4">
                        <div className="space-y-1.5">
                            <div className="flex items-center gap-2 text-zinc-400">
                                <Package size={10} />
                                <div className="text-[9px] font-black uppercase tracking-widest">Purchased Qty</div>
                            </div>
                            <div className="text-sm font-black text-zinc-600 dark:text-zinc-400 font-mono">
                                {row.sold_full}F <span className="text-[10px] opacity-40">&bull;</span> {row.sold_pcs}P
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <div className="flex items-center gap-2 text-orange-500/50">
                                <ArrowRightLeft size={10} className="text-orange-500" />
                                <div className="text-[9px] font-black uppercase tracking-widest text-orange-600">Return Qty</div>
                            </div>
                            <div className="text-sm font-black text-orange-600 font-mono">
                                {row.full}F <span className="text-[10px] opacity-40">&bull;</span> {row.pcs}P
                                {bonusReturnPcs > 0 && (
                                    <span className="ml-2 text-emerald-600 text-[10px]">
                                        (+{row.bonus_full}F {row.bonus_pcs}P Bonus)
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Sec 4: Asset Intelligence & Live Stock */}
                <div className="p-4 flex-1 min-w-[280px] bg-zinc-50/30 dark:bg-zinc-900/10">
                    <div className="grid grid-cols-2 gap-4 h-full">
                        <div className="flex flex-col justify-between truncate">
                            <div className="space-y-1">
                                <div className="flex items-center gap-1.5 text-zinc-400">
                                    <Banknote size={10} />
                                    <div className="text-[8px] font-black uppercase tracking-widest text-zinc-400">Purch Price</div>
                                </div>
                                <div className="text-sm font-black text-zinc-900 dark:text-white font-mono tracking-tighter">Rs {row.rate}</div>
                            </div>
                            <div className="space-y-1">
                                <div className="flex items-center gap-1.5 text-zinc-400 opacity-60">
                                    <Tags size={10} />
                                    <div className="text-[8px] font-black uppercase tracking-widest ">Cost T.P</div>
                                </div>
                                <div className="text-xs font-bold text-zinc-500 font-mono tracking-tighter">Rs {row.tp}</div>
                            </div>
                        </div>
                        <div className="flex flex-col justify-between items-end h-full">
                            <div className="flex flex-col items-end w-full">
                                <div className="text-[8px] font-black text-zinc-400 uppercase tracking-widest mb-0.5 flex items-center gap-1.5">
                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-live-pulse" />
                                    Live On-Hand Stock
                                </div>
                                <div className="text-xs font-black font-mono text-zinc-700 dark:text-zinc-200">
                                    {currentStockPcs} PCS <span className="text-[9px] font-medium text-zinc-400">({curFull}F • {curPcs}P)</span>
                                </div>
                            </div>
                            <div className="flex flex-col items-end my-1 w-full">
                                {totalReturnPcs > 0 && (
                                    <motion.div initial={{ y: 3, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
                                        className="text-[10px] font-black text-rose-500 flex items-center gap-0.5">
                                        <Minus size={9} className="stroke-[3]" /> {totalReturnPcs} PCS
                                    </motion.div>
                                )}
                                <div className="flex items-baseline gap-1 mt-0.5">
                                    <span className="text-[8px] font-bold text-zinc-400 uppercase mr-1">Projected:</span>
                                    <span className={`text-lg font-black tracking-tighter leading-none ${isExceeded ? 'text-rose-600' : 'text-emerald-600'}`}>{updatedStock}</span>
                                    <span className={`text-[9px] font-black uppercase ${isExceeded ? 'text-rose-600/60' : 'text-emerald-600/50'}`}>Pcs</span>
                                </div>
                                {isExceeded && (
                                    <div className="text-[8px] font-black uppercase tracking-tighter text-rose-500 bg-rose-500/10 px-1 py-0.5 rounded mt-0.5 text-right">
                                        Exceeds by {Math.abs(updatedStock)} PCS
                                    </div>
                                )}
                            </div>
                            <div className="flex items-center gap-2">
                                <Database size={11} className="text-zinc-300 dark:text-zinc-700" />
                                <span className="text-[8px] font-black text-zinc-400 uppercase tracking-[0.2em]">{row.packing} PCS/PK</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </Card>
    );
};

const TechLabel = ({ children, icon: Icon, label }: { children: React.ReactNode, icon?: any, label: string }) => (
    <div className="space-y-1 relative">
        <div className="flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-widest text-zinc-500 dark:text-zinc-400 mb-0.5">
            {Icon && <Icon size={10} className="text-zinc-400 dark:text-zinc-500" />}
            {label}
        </div>
        {children}
    </div>
);

// ───────────────────────────────────────────
// Main Component
// ───────────────────────────────────────────
export default function PurchaseReturnEditPage({ returnData, accounts, salemans, firms }: Props) {
    const scrollContainerRef = React.useRef<HTMLDivElement>(null);
    const [showSuccessDialog, setShowSuccessDialog] = useState(false);
    const [successData, setSuccessData] = useState<any>(null);

    // ── Header state ──────────────────────────
    const [date, setDate] = useState<Date>(new Date(returnData.date));
    const [calOpen, setCalOpen] = useState(false);
    const [invoiceNo, setInvoiceNo] = useState(returnData.invoice);
    const [selectedAccount, setSelectedAccount] = useState<Account | null>(() => {
        if (!returnData) return null;
        const found = accounts.find(a => a.id.toString() === returnData.supplier_id?.toString());
        if (found) return found;
        if ((returnData as any).supplier) {
            const supp = (returnData as any).supplier;
            return {
                id: supp.id,
                title: supp.title || supp.name || "Supplier #" + supp.id,
                saleman_id: supp.saleman_id ?? undefined
            };
        }
        return null;
    });
    const [accountSearch, setAccountSearch] = useState("");
    const [remarks, setRemarks] = useState(returnData.remarks || "");
    const [originalInvoiceNo, setOriginalInvoiceNo] = useState(returnData.original_invoice);
    const [selectedInvoice, setSelectedInvoice] = useState<(Invoice & { firm_id?: number }) | null>(() => {
        if (returnData.original_invoice) {
            return {
                id: 0, // not critical for init
                invoice: returnData.original_invoice,
                date: returnData.date,
                net_total: 0,
                remaining_amount: 0,
                status: "",
                firm_id: returnData.firm_id ?? undefined
            };
        }
        return null;
    });
    const [previousBalance, setPreviousBalance] = useState<number>(toNum((returnData as any).previous_balance));
    const [outstandingBalance, setOutstandingBalance] = useState<number | null>(null);
    const [creditBalance, setCreditBalance] = useState<number | null>(null);
    const [advanceBalance, setAdvanceBalance] = useState<number | null>(null);
    const [extraDiscount, setExtraDiscount] = useState<number>(toNum((returnData as any).extra_discount));
    const [refundAmount, setRefundAmount] = useState(toNum((returnData as any).paid_amount || 0));

    // Firm state
    const defaultFirm = firms?.find(f => f.defult);
    const [selectedFirmId, setSelectedFirmId] = useState<string>(returnData.firm_id?.toString() || (defaultFirm ? defaultFirm.id.toString() : "0"));

    // Automatically detect and select the firm of the selected original invoice
    useEffect(() => {
        if (selectedInvoice && selectedInvoice.firm_id) {
            setSelectedFirmId(selectedInvoice.firm_id.toString());
        }
    }, [selectedInvoice]);

    // ── Invoice Dialog state ───────────────────
    const [invoiceDialogOpen, setInvoiceDialogOpen] = useState(false);
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [invoiceSearch, setInvoiceSearch] = useState("");
    const [loadingInvoices, setLoadingInvoices] = useState(false);

    // ── State flags ──────────────────────────
    const [isSaving, setIsSaving] = useState(false);
    const [desktopAccOpen, setDesktopAccOpen] = useState(false);

    // ── Item rows ─────────────────────────────
    const getEmptyRow = (): RowData => ({
        id: Date.now() + Math.random(),
        item_id: null,
        item_title: "",
        full: 0,
        pcs: 0,
        sold_full: 0,
        sold_pcs: 0,
        rate: 0,
        discPercent: 0,
        discReadOnly: false,
        amount: 0,
        packing: 1,
        bonus_full: 0,
        bonus_pcs: 0,
    });

    const [rows, setRows] = useState<RowData[]>([]);
    const [selectedRowItemId, setSelectedRowItemId] = useState<number | null>(null);
    const [supplierItems, setSupplierItems] = useState<any[]>([]);

    const [assignItemDialogOpen, setAssignItemDialogOpen] = useState(false);
    const [assignSearch, setAssignSearch] = useState("");
    const [selectedAssignIds, setSelectedAssignIds] = useState<number[]>([]);

    useEffect(() => {
        if (returnData.items) {
            const initialRows = returnData.items.map(it => {
                const packing = toNum(it.item?.packing_qty || it.item?.packing_full || 1);
                const base = (toNum(it.qty_carton) * packing + toNum(it.qty_pcs)) * toNum(it.trade_price);
                const discAmt = toNum(it.discount);
                const discVal = (discAmt > 0 && base > 0) ? +((discAmt / base) * 100).toFixed(2) : 0;

                const origReturnPcs = (toNum(it.qty_carton) * packing + toNum(it.qty_pcs)) + (toNum(it.bonus_qty_carton || 0) * packing + toNum(it.bonus_qty_pcs || 0));
                return {
                    id: it.id,
                    item_id: it.item_id,
                    item_title: it.item?.title ?? "Unknown Item",
                    full: toNum(it.qty_carton),
                    pcs: toNum(it.qty_pcs),
                    sold_full: toNum(it.qty_carton),
                    sold_pcs: toNum(it.qty_pcs),
                    rate: toNum(it.trade_price),
                    discPercent: discVal,
                    discReadOnly: true,
                    amount: toNum(it.subtotal),
                    packing: packing,
                    bonus_full: toNum(it.bonus_qty_carton || 0),
                    bonus_pcs: toNum(it.bonus_qty_pcs || 0),
                    current_stock: toNum(it.item?.available_stock ?? it.item?.total_stock_pcs ?? 0),
                    original_return_pcs: origReturnPcs,
                    purchase_date: returnData.date,
                    purchase_invoice: returnData.original_invoice,
                    tp: toNum(it.item?.trade_price),
                    supplier_name: (returnData as any).supplier?.title ?? "Supplier",
                };
            });
            setRows(initialRows);
            if (initialRows.length > 0) setSelectedRowItemId(initialRows[0].item_id);
        }
    }, [returnData]);

    useEffect(() => {
        if (selectedAccount) {
            fetch(`/account/${selectedAccount.id}/detailed-balances`)
                .then(r => r.json())
                .then(data => {
                    setPreviousBalance(toNum(data.previous_balance));
                    setOutstandingBalance(toNum(data.outstanding));
                    setCreditBalance(toNum(data.credit_balance));
                    setAdvanceBalance(toNum(data.advance_balance));
                })
                .catch(console.error);

            fetch(`/purchase-return/supplier/${selectedAccount.id}/purchased-items`)
                .then(r => r.json())
                .then(data => { if (Array.isArray(data)) setSupplierItems(data); })
                .catch(console.error);
        }
    }, [selectedAccount]);

    // ── Handlers ──────────────────────────────
    const handleAccountSelect = (picked: SmartAccount | null) => {
        const acc: Account | null = picked
            ? {
                id: picked.id,
                title: picked.title,
                saleman_id: picked.saleman_id ?? undefined,
            }
            : null;
        setSelectedAccount(acc);
        setSelectedInvoice(null);
        setOriginalInvoiceNo("");
        setRows([getEmptyRow()]);
        setInvoices([]);
        setPreviousBalance(0);
        setOutstandingBalance(null);
        setCreditBalance(null);
        setAdvanceBalance(null);
        setExtraDiscount(0);
        setDesktopAccOpen(false);
    };

    const openInvoiceDialog = () => {
        if (!selectedAccount) return;
        setInvoiceDialogOpen(true);
        setLoadingInvoices(true);
        fetch(`/purchase-return/supplier/${selectedAccount.id}/invoices`)
            .then(r => r.json())
            .then(data => { if (Array.isArray(data)) setInvoices(data); })
            .catch(console.error)
            .finally(() => setLoadingInvoices(false));
    };

    const handleSelectInvoice = (inv: Invoice) => {
        setInvoiceDialogOpen(false);
        setSelectedInvoice(inv);
        setOriginalInvoiceNo(inv.invoice);
        fetch(`/purchase-return/invoice/${inv.id}/items`)
            .then(r => r.json())
            .then(data => {
                const items = data.items || data;
                if (Array.isArray(items)) {
                    const loadedRows = items.map((pi: any) => {
                        const s_full = toNum(pi.qty_carton);
                        const s_pcs = toNum(pi.qty_pcs);
                        const rate = toNum(pi.trade_price);
                        const it = pi.item;
                        const packing = toNum(it?.packing_qty || it?.packing_full || 1);
                        const base = (s_full * packing + s_pcs) * rate;
                        const discAmt = toNum(pi.discount || 0);
                        const discVal = (discAmt > 0 && base > 0) ? +((discAmt / base) * 100).toFixed(2) : 0;

                        return {
                            id: Math.random(),
                            item_id: pi.item_id,
                            item_title: it?.title ?? "",
                            full: 0, 
                            pcs: 0,
                            sold_full: s_full,
                            sold_pcs: s_pcs,
                            rate: rate,
                            discPercent: discVal,
                            discReadOnly: true,
                            amount: 0,
                            packing: packing,
                            bonus_full: 0,
                            bonus_pcs: 0,
                            current_stock: toNum(it?.available_stock ?? it?.total_stock_pcs ?? 0),
                            original_return_pcs: 0,
                            purchase_date: inv.date,
                            purchase_invoice: inv.invoice,
                            tp: toNum(it?.trade_price),
                            supplier_name: selectedAccount?.title ?? "Supplier",
                        };
                    });
                    setRows(loadedRows.length > 0 ? loadedRows : [getEmptyRow()]);
                    if (loadedRows.length > 0) {
                        setTimeout(() => focusRowAtIndex(0, "full"), 90);
                    }
                }
            });
    };

    const handleBulkAddItems = () => {
        const itemsToAdd = supplierItems.filter(ci => selectedAssignIds.includes(ci.id));
        const newRows = itemsToAdd.map(pi => {
            const s_full = toNum(pi.qty_carton);
            const s_pcs = toNum(pi.qty_pcs);
            const rate = toNum(pi.last_trade_price ?? 0);
            const it = pi.item;
            const packing = toNum(it?.packing_qty || it?.packing_full || 1);
            const base = (s_full * packing + s_pcs) * rate;
            const discAmt = toNum(pi.discount || 0);
            const discVal = (discAmt > 0 && base > 0) ? +((discAmt / base) * 100).toFixed(2) : 0;

            return {
                id: Math.random(),
                item_id: pi.item_id,
                item_title: it?.title ?? "",
                full: 0,
                pcs: 0,
                sold_full: s_full,
                sold_pcs: s_pcs,
                rate: rate,
                discPercent: discVal,
                discReadOnly: true,
                amount: 0,
                packing: packing,
                bonus_full: 0,
                bonus_pcs: 0
            };
        });

        setRows(prev => {
            const existing = prev.filter(r => r.item_id !== null);
            return [...existing, ...newRows];
        });

        setAssignItemDialogOpen(false);
        setSelectedAssignIds([]);
        setAssignSearch("");
    };

    // ── Calculations ───────────────────────────
    const rowsWithAmount = useMemo(() => {
        return rows.map(r => {
            const packing = toNum(r.packing || 1);
            const rate = toNum(r.rate);
            const baseAmount = (toNum(r.full) * rate) + (toNum(r.pcs) * (rate / packing));
            const discAmount = (toNum(r.discPercent) / 100) * baseAmount;
            return { ...r, amount: Math.round(baseAmount - discAmount) };
        });
    }, [rows]);

    const {
        selectedRowId,
        setRowRef,
        setCellRef,
        selectRow,
        handleCellKeyDown,
        focusRowAtIndex,
    } = useInvoiceRowNavigation({
        rows: rowsWithAmount,
        isModalOpen:
            invoiceDialogOpen ||
            assignItemDialogOpen ||
            desktopAccOpen ||
            showSuccessDialog ||
            calOpen,
        onRowFocus: (row) => {
            setSelectedRowItemId(row.item_id ?? null);
        },
    });

    const desktopAccountTriggerRef = useRef<HTMLButtonElement>(null);
    const sourceInvoiceBtnRef = useRef<HTMLButtonElement>(null);

    // Edit page auto-focus: focus first return item's Full qty input on mount
    useEffect(() => {
        const timer = setTimeout(() => {
            if (rowsWithAmount.some((r) => r.item_id !== null)) {
                focusRowAtIndex(0, "full");
            } else {
                scheduleVisibleFocus([sourceInvoiceBtnRef, desktopAccountTriggerRef], { delayMs: 0 });
            }
        }, 90);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const totals = useMemo(() => {
        let gross = 0, disc = 0, total_full = 0, total_pcs = 0;
        rowsWithAmount.forEach(r => {
            const packing = toNum(r.packing || 1);
            const rate = toNum(r.rate);
            const base = (toNum(r.full) * rate) + (toNum(r.pcs) * (rate / packing));
            const d = (toNum(r.discPercent) / 100) * base;
            gross += base;
            disc += d;
            total_full += toNum(r.full);
            total_pcs += toNum(r.pcs);
        });
        return {
            gross: Math.round(gross),
            disc: Math.round(disc),
            net: Math.round(gross - disc),
            total_full,
            total_pcs
        };
    }, [rowsWithAmount]);

    const filteredAccounts = useMemo(() => {
        const q = accountSearch.toLowerCase();
        return accounts.filter(a => a.title.toLowerCase().includes(q));
    }, [accounts, accountSearch]);

    const updateRow = (id: number, field: keyof RowData, value: any) => {
        setRows(prev => prev.map(r => {
            if (r.id !== id) return r;
            const updated = { ...r, [field]: value };
            
            if (field === 'full' || field === 'pcs') {
                const packing = toNum(r.packing || 1);
                const maxTotalPcs = toNum(r.sold_full) * packing + toNum(r.sold_pcs);
                const currentTotalPcs = toNum(updated.full) * packing + toNum(updated.pcs);

                if (maxTotalPcs > 0 && currentTotalPcs > maxTotalPcs) {
                    if (field === 'full') {
                        updated.full = Math.floor(maxTotalPcs / packing);
                        updated.pcs = maxTotalPcs % packing;
                    } else {
                        updated.pcs = maxTotalPcs - (toNum(updated.full) * packing);
                    }
                }
            }
            return updated;
        }));
    };

    const handleExtraDiscountChange = (val: number) => {
        if (val < 0) return;
        if (val > totals.net) {
            toast.warning("Extra discount cannot exceed return total.");
            setExtraDiscount(totals.net);
            return;
        }
        setExtraDiscount(val);
    };

    const handleSave = () => {
        if (isSaving) return;
        const validRows = rowsWithAmount.filter(r => r.item_id !== null && (r.full > 0 || r.pcs > 0 || r.bonus_full > 0 || r.bonus_pcs > 0));

        if (!selectedAccount) { alert("Please identify the supplier first."); return; }
        if (validRows.length === 0) { alert("Please enter return quantities."); return; }

        setIsSaving(true);
        const payload = {
            date: date.toISOString().split('T')[0],
            invoice: invoiceNo,
            original_invoice: originalInvoiceNo,
            supplier_id: selectedAccount.id,
            previous_balance: previousBalance,
            salesman_id: selectedAccount.saleman_id ?? null,
            firm_id: selectedFirmId && selectedFirmId !== "0" ? Number(selectedFirmId) : null,
            no_of_items: validRows.length,
            gross_total: totals.gross,
            discount_total: totals.disc,
            net_total: totals.net,
            extra_discount: extraDiscount,
            remarks: remarks,
            items: validRows.map(r => {
                const packing = toNum(r.packing || 1);
                const rate = toNum(r.rate);
                const base = (toNum(r.full) * rate) + (toNum(r.pcs) * (rate / packing));
                const d = (toNum(r.discPercent) / 100) * base;
                return {
                    item_id: r.item_id,
                    qty_carton: r.full,
                    qty_pcs: r.pcs,
                    total_pcs: ((toNum(r.full) + toNum(r.bonus_full || 0)) * packing) + toNum(r.pcs) + toNum(r.bonus_pcs || 0),
                    bonus_qty_carton: r.bonus_full,
                    bonus_qty_pcs: r.bonus_pcs,
                    trade_price: r.rate,
                    discount: Math.round(d),
                    subtotal: Math.round(base - d),
                };
            }),
            paid_amount: refundAmount,
            remaining_amount: totals.net - extraDiscount - refundAmount,
        };

        router.put(`/purchase-return/${returnData.id}`, payload, {
            onSuccess: (page) => {
                setIsSaving(false);
                const flashError = (page.props as any)?.flash?.error;
                if (flashError) {
                    return;
                }
                const id = (page.props as any).id || (page.props as any).flash?.id || returnData.id;
                setSuccessData({
                    supplierName: selectedAccount?.title || "Supplier",
                    totalAmount: totals.net - extraDiscount,
                    itemCount: validRows.length,
                    totalFull: validRows.reduce((acc, r) => acc + toNum(r.full), 0),
                    totalPcs: validRows.reduce((acc, r) => acc + toNum(r.pcs), 0),
                    totalDiscount: totals.disc,
                    purchaseReturnId: id,
                });
                setShowSuccessDialog(true);
            },
            onError: (err) => {
                setIsSaving(false);
                console.error(err);
                alert("Critical error during update protocol.");
            },
        });
    };

    return (
        <SidebarProvider defaultOpen={false} style={{ "--sidebar-width": "16rem", "--header-height": "3.5rem" } as React.CSSProperties}>
            <AppSidebar variant="inset" />
            <SidebarInset className="bg-zinc-50 dark:bg-zinc-950 overflow-hidden flex flex-col h-screen">
                <SiteHeader breadcrumbs={breadcrumbs} />

                <main ref={scrollContainerRef} className="flex-1 overflow-auto md:overflow-hidden p-2.5 md:p-3.5 flex flex-col md:flex-row gap-3 xl:gap-4 scroll-smooth text-foreground">
                    <div className="flex-1 flex flex-col gap-2.5 xl:gap-3 md:overflow-hidden min-w-0">
                        {/* Control Deck */}
                        <Card className={`p-2.5 xl:p-3 ${CARD_BASE} ${PREMIUM_ROUNDING_MD} grid grid-cols-12 gap-2.5 xl:gap-3 items-end relative overflow-hidden`}>
                            <div className={`absolute top-0 left-0 w-1.5 h-full bg-orange-500`} />
                            <div className="col-span-3">
                                <TechLabel label="Return Date" icon={CalendarIcon}>
                                    <Popover open={calOpen} onOpenChange={setCalOpen}>
                                        <PopoverTrigger asChild>
                                            <Button variant="outline" className={`w-full justify-between h-8 ${PREMIUM_ROUNDING_MD} font-bold text-xs bg-zinc-50 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 transition-all hover:border-orange-500`}>
                                                {fmtDate(date.toISOString())}
                                                <CalendarIcon size={12} className="text-zinc-400" />
                                            </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0 border border-zinc-300 dark:border-zinc-700 shadow-2xl" align="start">
                                            <Calendar mode="single" selected={date} onSelect={(d) => { if (d) { setDate(d); setCalOpen(false); } }} />
                                        </PopoverContent>
                                    </Popover>
                                </TechLabel>
                            </div>

                            <div className="col-span-5">
                                <TechLabel label="Supplier Designation" icon={UserIcon}>
                                    <SmartAccountTrigger
                                        ref={desktopAccountTriggerRef}
                                        value={selectedAccount ? { id: selectedAccount.id, title: selectedAccount.title } : null}
                                        onClick={() => setDesktopAccOpen(true)}
                                        onClear={() => handleAccountSelect(null)}
                                        onKeyDown={(e) => handleTabJump(e, [sourceInvoiceBtnRef])}
                                        placeholder="Identify Supplier..."
                                        className={`w-full h-8 ${PREMIUM_ROUNDING_MD} font-black text-xs uppercase tracking-tighter bg-zinc-50 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 hover:border-orange-500`}
                                    />
                                </TechLabel>
                            </div>

                            <div className="col-span-4">
                                <TechLabel label="Verification No" icon={Hash}>
                                    <Input value={invoiceNo} onChange={e => setInvoiceNo(e.target.value)} className={`h-8 border-zinc-200 dark:border-zinc-700 font-black text-xs tracking-[0.2em] bg-zinc-50 dark:bg-zinc-800 ${PREMIUM_ROUNDING_MD} text-orange-600 focus-visible:ring-orange-500`} />
                                </TechLabel>
                            </div>
                        </Card>

                        {/* Transaction Bar / Action Deck */}
                        <AnimatePresence>
                            {selectedAccount && (
                                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                                    <Card className={`p-0 ${PREMIUM_GRADIENT} ${PREMIUM_ROUNDING_MD} border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden relative group`}>
                                        <div className={`absolute inset-0 opacity-[0.03] dark:opacity-10 ${ACCENT_GRADIENT}`} style={{ mixBlendMode: 'overlay' }} />
                                        <div className="flex flex-col md:flex-row items-center justify-between p-2.5 px-3.5 relative z-10 font-mono gap-3">
                                            <div className="flex items-center gap-3">
                                                <button ref={sourceInvoiceBtnRef} onClick={openInvoiceDialog} className={`flex items-center gap-2.5 px-3 py-1.5 border border-zinc-200 dark:border-zinc-800 ${PREMIUM_ROUNDING_MD} bg-zinc-50 dark:bg-zinc-800 hover:border-orange-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/50 transition-all group`}>
                                                    <div className="flex flex-col items-start leading-none uppercase">
                                                        <span className="text-[8px] font-black text-zinc-400 dark:text-zinc-500 group-hover:text-orange-500 transition-colors tracking-widest leading-none mb-0.5">Source Document</span>
                                                        <span className="text-[11px] font-black text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                                                            {originalInvoiceNo || "SELECT SOURCE INVOICE"}
                                                            <ArrowRightLeft size={11} className="text-orange-500" />
                                                        </span>
                                                    </div>
                                                </button>
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <Button onClick={openInvoiceDialog} size="sm" variant="outline" className={`h-8 px-3 text-[10px] font-black uppercase tracking-wider border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 ${PREMIUM_ROUNDING_MD} hover:border-orange-500 shadow-sm`}>
                                                    Replace Reference
                                                </Button>
                                                <Button onClick={() => setAssignItemDialogOpen(true)} size="sm" className={`h-8 px-3 ${t.gradient} text-white font-black text-[10px] uppercase tracking-wider ${PREMIUM_ROUNDING_MD} shadow-sm`}>
                                                    <Plus size={12} className="mr-1" />
                                                    Assign Bulk
                                                </Button>
                                            </div>
                                        </div>
                                    </Card>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Item Manifest */}
                        <div className={`flex-1 flex flex-col ${CARD_BASE} ${PREMIUM_ROUNDING_MD} overflow-hidden min-h-0`}>
                            <div className="overflow-x-auto custom-scrollbar flex-1 flex flex-col min-h-0">
                                <div className="min-w-[850px] xl:min-w-0 flex-1 flex flex-col min-h-0">
                                    <div className={`grid grid-cols-12 bg-zinc-50 dark:bg-zinc-900 p-2 border-b border-zinc-100 dark:border-zinc-800 font-black text-[9px] uppercase tracking-widest text-zinc-500 shrink-0`}>
                                        <div className="col-span-3">Inventory Identification</div>
                                        <div className="col-span-3 text-center text-orange-600">Return Qty</div>
                                        <div className="col-span-2 text-center">Unit Val</div>
                                        <div className="col-span-1 text-center">Dec %</div>
                                        <div className="col-span-3 text-right pr-6">Position Net</div>
                                    </div>
                                    <div className="flex-1 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800 min-h-0 custom-scrollbar">
                                        {rowsWithAmount.map((row, idx) => (
                                            <div
                                                key={row.id}
                                                ref={setRowRef(row.id)}
                                                onClick={() => selectRow(row)}
                                                className={`grid grid-cols-12 gap-2.5 p-2 items-center group cursor-pointer transition-colors ${
                                                    selectedRowId === row.id
                                                        ? "bg-orange-50/80 dark:bg-orange-950/25 border-orange-200 dark:border-orange-900/60 shadow-[inset_4px_0_0_0_#f97316]"
                                                        : "hover:bg-zinc-50 dark:hover:bg-zinc-800/30"
                                                }`}
                                            >
                                                <div className="col-span-3">
                                                    <div className="flex flex-col">
                                                        <span className="text-xs font-black uppercase truncate leading-tight">{row.item_title}</span>
                                                        <span className="text-[9px] font-mono text-zinc-400">ID: {row.item_id}</span>
                                                    </div>
                                                </div>
                                                <div className="col-span-3 grid grid-cols-4 gap-1">
                                                    <Input
                                                        ref={setCellRef(row.id, "full")}
                                                        type="number"
                                                        value={row.full || ""}
                                                        onFocus={() => selectRow(row)}
                                                        onKeyDown={(e) => handleCellKeyDown(e, idx, "full")}
                                                        onChange={e => updateRow(row.id, 'full', toNum(e.target.value))}
                                                        className={`h-7 text-center font-mono text-[10px] font-black ${PREMIUM_ROUNDING_MD}`}
                                                        placeholder="F"
                                                        title="Full cartons"
                                                    />
                                                    <Input
                                                        ref={setCellRef(row.id, "pcs")}
                                                        type="number"
                                                        value={row.pcs || ""}
                                                        onFocus={() => selectRow(row)}
                                                        onKeyDown={(e) => handleCellKeyDown(e, idx, "pcs")}
                                                        onChange={e => updateRow(row.id, 'pcs', toNum(e.target.value))}
                                                        className={`h-7 text-center font-mono text-[10px] font-black ${PREMIUM_ROUNDING_MD}`}
                                                        placeholder="P"
                                                        title="Loose pieces"
                                                    />
                                                    <Input
                                                        ref={setCellRef(row.id, "bonus_full")}
                                                        type="number"
                                                        value={row.bonus_full || ""}
                                                        onFocus={() => selectRow(row)}
                                                        onKeyDown={(e) => handleCellKeyDown(e, idx, "bonus_full")}
                                                        onChange={e => updateRow(row.id, 'bonus_full', toNum(e.target.value))}
                                                        className={`h-7 text-center font-mono text-[10px] font-black text-emerald-600 ${PREMIUM_ROUNDING_MD}`}
                                                        placeholder="BF"
                                                        title="Bonus cartons"
                                                    />
                                                    <Input
                                                        ref={setCellRef(row.id, "bonus_pcs")}
                                                        type="number"
                                                        value={row.bonus_pcs || ""}
                                                        onFocus={() => selectRow(row)}
                                                        onKeyDown={(e) => handleCellKeyDown(e, idx, "bonus_pcs")}
                                                        onChange={e => updateRow(row.id, 'bonus_pcs', toNum(e.target.value))}
                                                        className={`h-7 text-center font-mono text-[10px] font-black text-emerald-600 ${PREMIUM_ROUNDING_MD}`}
                                                        placeholder="BP"
                                                        title="Bonus pieces"
                                                    />
                                                </div>
                                                <div className="col-span-2">
                                                    <Input
                                                        ref={setCellRef(row.id, "rate")}
                                                        type="number"
                                                        value={row.rate || ""}
                                                        onFocus={() => selectRow(row)}
                                                        onKeyDown={(e) => handleCellKeyDown(e, idx, "rate")}
                                                        onChange={e => updateRow(row.id, 'rate', toNum(e.target.value))}
                                                        className={`h-7 text-right font-mono text-[10px] font-black ${PREMIUM_ROUNDING_MD}`}
                                                    />
                                                </div>
                                                <div className="col-span-1">
                                                    <Input
                                                        ref={setCellRef(row.id, "disc")}
                                                        type="number"
                                                        value={row.discPercent || ""}
                                                        onFocus={() => selectRow(row)}
                                                        onKeyDown={(e) => handleCellKeyDown(e, idx, "disc")}
                                                        onChange={e => updateRow(row.id, 'discPercent', toNum(e.target.value))}
                                                        className={`h-7 text-center font-mono text-[10px] font-bold ${PREMIUM_ROUNDING_MD}`}
                                                    />
                                                </div>
                                                <div className="col-span-3 flex items-center justify-end gap-2 pr-4 text-xs font-black">
                                                    Rs {row.amount.toLocaleString()}
                                                    <button className="opacity-0 group-hover:opacity-100 text-rose-500 p-1" onClick={() => setRows(p => p.filter(r => r.id !== row.id))}>
                                                        <Trash2 size={11} />
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                            <div className="p-2 bg-zinc-50 dark:bg-zinc-900 border-t border-zinc-100 dark:border-zinc-800 shrink-0">
                                <Button variant="outline" size="sm" className="h-7 text-[9px] font-black uppercase px-2.5" onClick={() => setAssignItemDialogOpen(true)}>
                                    <Plus size={12} className="mr-1.5" /> Assign Bulk
                                </Button>
                            </div>

                            {/* Active Item Intelligence */}
                            {rowsWithAmount.some(r => r.item_id && r.item_id === selectedRowItemId) && (
                                <div className="p-2.5 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/30 dark:bg-zinc-900/10 shrink-0">
                                    <div className="flex items-center gap-1.5 mb-1.5 px-1">
                                        <Info size={13} className="text-orange-500" />
                                        <span className="text-[9px] font-black uppercase text-zinc-500 tracking-[0.2em]">Active Item Intelligence</span>
                                    </div>
                                    <div className="w-full">
                                        {rowsWithAmount.filter(r => r.item_id && r.item_id === selectedRowItemId).map((row) => (
                                            <ItemDetailCard key={row.id} row={row} />
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Financial Auditor Sidebar */}
                    <aside className="w-full lg:w-72 xl:w-76 flex flex-col gap-2.5 md:h-full shrink-0 min-w-0">
                        <Card className={`p-0 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xl ${PREMIUM_ROUNDING_MD} flex-1 flex flex-col justify-between max-h-full min-h-0 overflow-hidden`}>
                            <div className="overflow-y-auto min-h-0 custom-scrollbar p-3 flex-1 space-y-2.5">
                                <h3 className="text-zinc-500 text-[9px] font-black uppercase tracking-widest">Financial Summary</h3>
                                <div className="space-y-2">
                                    <div className="flex justify-between items-end border-b border-zinc-100 dark:border-zinc-800 pb-1.5">
                                        <div className="text-[9px] font-black text-zinc-500 uppercase">Return Subtotal</div>
                                        <div className="text-xs font-bold">Rs {totals.net.toLocaleString()}</div>
                                    </div>
                                    <div className="flex justify-between border-t border-zinc-100 dark:border-zinc-800 pt-1.5">
                                        <div className="text-[9px] font-black text-zinc-500 uppercase">Total Boxes</div>
                                        <div className="text-xs font-bold">{totals.total_full}</div>
                                    </div>
                                    <div className="flex justify-between border-t border-zinc-100 dark:border-zinc-800 pt-1.5">
                                        <div className="text-[9px] font-black text-zinc-500 uppercase">Total Pieces</div>
                                        <div className="text-xs font-bold">{totals.total_pcs}</div>
                                    </div>
                                    <div className="flex justify-between border-t border-zinc-100 dark:border-zinc-800 pt-1.5 border-b pb-1.5">
                                        <div className="text-[9px] font-black text-rose-500 uppercase">Discount Delta</div>
                                        <div className="text-xs font-bold text-rose-600">- {totals.disc.toLocaleString()}</div>
                                    </div>

                                    <TechLabel label="Extra Discount" icon={BadgePercent}>
                                        <div className="relative">
                                            <Input type="number" value={extraDiscount || ""} onChange={e => handleExtraDiscountChange(toNum(e.target.value))}
                                                className={`h-8 bg-zinc-50 dark:bg-white/5 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white font-bold text-xs px-3 ${PREMIUM_ROUNDING_MD} focus-visible:ring-orange-500`} placeholder="0.00" />
                                        </div>
                                    </TechLabel>

                                    <div className="bg-orange-600 text-white p-2.5 rounded-lg space-y-0.5">
                                        <div className="text-[8px] font-black uppercase opacity-75">Net Return Amount</div>
                                        <div className="text-xl font-black tracking-tighter">Rs {(totals.net - extraDiscount).toLocaleString()}</div>
                                    </div>

                                    <div className="h-px bg-zinc-100 dark:bg-zinc-800" />

                                    <div className="grid grid-cols-2 gap-2.5">
                                        <div className="space-y-0.5">
                                            <div className="text-[8px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">
                                                Previous Balance
                                            </div>
                                            <div className="text-[11px] font-bold text-zinc-800 dark:text-zinc-100 font-mono tracking-tighter">
                                                {fmtBalance(previousBalance, true)}
                                            </div>
                                        </div>
                                        <div className="space-y-0.5 text-right">
                                            <div className="text-[8px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">
                                                New Balance
                                            </div>
                                            <div className="text-[11px] font-bold text-zinc-800 dark:text-zinc-100 font-mono tracking-tighter">
                                                {fmtBalance(previousBalance - (totals.net - extraDiscount) + refundAmount, true)}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="h-px bg-zinc-100 dark:bg-zinc-800" />

                                    <TechLabel label="Firm Branding" icon={Building2}>
                                        <Select value={selectedFirmId} onValueChange={setSelectedFirmId}>
                                            <SelectTrigger className={`h-8 w-full border-zinc-200 dark:border-zinc-800 bg-white/50 dark:bg-zinc-950/50 text-zinc-900 dark:text-white text-xs ${PREMIUM_ROUNDING_MD}`}>
                                                <SelectValue placeholder="Select Firm..." />
                                            </SelectTrigger>
                                            <SelectContent side="top">
                                                <SelectItem value="0">No Branding</SelectItem>
                                                {firms?.map((firm) => (
                                                    <SelectItem key={firm.id} value={firm.id.toString()}>{firm.name}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </TechLabel>

                                    <TechLabel label="Refund Liquidation (Paid)" icon={Banknote}>
                                        <div className="relative">
                                            <Input type="number" value={refundAmount || ""} onChange={e => setRefundAmount(toNum(e.target.value))}
                                                className={`h-8 font-mono font-black text-sm tracking-tighter pl-9 bg-white/50 dark:bg-zinc-950/50 border-zinc-200 dark:border-zinc-800 ${PREMIUM_ROUNDING_MD} text-orange-600 transition-all focus:ring-2 focus:ring-orange-500/20`} placeholder="0.00" />
                                            <div className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400">
                                                <ArrowDownToLine size={14} />
                                            </div>
                                        </div>
                                    </TechLabel>
                                </div>
                                <TechLabel label="Admin Remarks" icon={Info}>
                                    <Input value={remarks} onChange={e => setRemarks(e.target.value)} className="h-8 text-xs" placeholder="Memo..." />
                                </TechLabel>
                            </div>

                            {/* Pinned Sticky Action Footer */}
                            <div className="p-2.5 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shrink-0 space-y-1.5 relative z-10">
                                <Button className={`w-full h-9.5 ${SIGNAL_ORANGE} ${PREMIUM_ROUNDING_MD} font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 group/save overflow-hidden relative shadow-lg transition-all hover:scale-[1.01] active:scale-[0.99]`}
                                    onClick={handleSave} disabled={isSaving}>
                                    {isSaving ? (
                                        <RotateCcw className="animate-spin" size={15} />
                                    ) : (
                                        <>
                                            <CheckCircle2 size={15} className="group-hover:scale-110 transition-transform" />
                                            Update Return
                                        </>
                                    )}
                                </Button>

                                <Button variant="outline" className={`w-full h-7.5 ${PREMIUM_ROUNDING_MD} font-black uppercase tracking-widest text-[9px] text-zinc-500 border-zinc-200 dark:border-zinc-800 transition-all hover:bg-zinc-100 dark:hover:bg-zinc-800`}
                                    onClick={() => router.get("/purchase-return")}>
                                    Decline Logic
                                </Button>
                            </div>
                        </Card>
                    </aside>
                </main>

                <Dialog open={invoiceDialogOpen} onOpenChange={setInvoiceDialogOpen}>
                    <DialogContent className="max-w-3xl bg-white dark:bg-zinc-900 p-0 overflow-hidden">
                        <div className="p-6 border-b border-zinc-100 dark:border-zinc-800 font-black text-xl uppercase tracking-tighter">Purchase Registry</div>
                        <div className="p-4 max-h-[500px] overflow-auto space-y-2">
                            {loadingInvoices ? <div className="text-center py-10 opacity-50 font-black">SCANNING...</div> : invoices.map(inv => (
                                <button key={inv.id} className="w-full text-left p-4 border border-zinc-100 dark:border-zinc-800 rounded-xl hover:border-orange-500 transition-all flex justify-between items-center group" onClick={() => handleSelectInvoice(inv)}>
                                    <div>
                                        <div className="font-black text-lg uppercase tracking-tight">{inv.invoice}</div>
                                        <div className="text-[10px] font-mono text-zinc-400">{fmtDate(inv.date)}</div>
                                    </div>
                                    <div className="text-right">
                                        <div className="font-black text-orange-600">Rs {toNum(inv.remaining_amount).toLocaleString()}</div>
                                        <div className="text-[9px] font-bold opacity-40 uppercase">Outstanding</div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </DialogContent>
                </Dialog>

                <Dialog open={assignItemDialogOpen} onOpenChange={setAssignItemDialogOpen}>
                    <DialogContent className="max-w-4xl bg-white dark:bg-zinc-900 p-0 overflow-hidden">
                        <div className="p-6 border-b border-zinc-100 dark:border-zinc-800 flex justify-between items-center">
                            <h2 className="text-xl font-black uppercase tracking-tighter">Inventory Access</h2>
                            <Input placeholder="FILTER ITEMS..." value={assignSearch} onChange={e => setAssignSearch(e.target.value)} className="w-64 h-9 text-xs" />
                        </div>
                        <div className="max-h-[500px] overflow-auto p-4 grid grid-cols-2 gap-3">
                            {supplierItems.filter(ci => !assignSearch || ci.item?.title.toLowerCase().includes(assignSearch.toLowerCase())).map(ci => (
                                <div key={ci.id} className={`p-4 border rounded-xl cursor-pointer transition-all ${selectedAssignIds.includes(ci.id) ? 'border-orange-500 bg-orange-500/5' : 'border-zinc-100 dark:border-zinc-800'}`} onClick={() => {
                                    setSelectedAssignIds(prev => prev.includes(ci.id) ? prev.filter(x => x !== ci.id) : [...prev, ci.id]);
                                }}>
                                    <div className="flex justify-between items-start">
                                        <span className="text-xs font-black uppercase">{ci.item?.title}</span>
                                        <Checkbox checked={selectedAssignIds.includes(ci.id)} />
                                    </div>
                                    <div className="text-[9px] font-mono mt-2 opacity-50 uppercase tracking-widest">{ci.invoice_no} | {fmtDate(ci.date)}</div>
                                </div>
                            ))}
                        </div>
                        <div className="p-4 border-t border-zinc-100 dark:border-zinc-800 flex justify-end gap-2">
                            <Button variant="ghost" className="text-[10px] font-black uppercase" onClick={() => setAssignItemDialogOpen(false)}>Cancel</Button>
                            <Button className="bg-orange-500 text-white text-[10px] font-black uppercase" onClick={handleBulkAddItems}>Add to Protocol</Button>
                        </div>
                    </DialogContent>
                </Dialog>

                <style>{`
                    .custom-scrollbar::-webkit-scrollbar { width: 4px; }
                    .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                    .custom-scrollbar::-webkit-scrollbar-thumb { background: #3f3f46; border-radius: 10px; }
                `}</style>
                {/* Smart Supplier Selection Dialog (F1) */}
                <SmartAccountDialog
                    open={desktopAccOpen}
                    onOpenChange={setDesktopAccOpen}
                    context="purchase_return"
                    selectedAccountId={selectedAccount?.id ?? null}
                    onSelect={(acc) => handleAccountSelect(acc)}
                    onAfterSelect={() => scheduleVisibleFocus([sourceInvoiceBtnRef], { delayMs: 80, retries: 5 })}
                    f1Disabled={invoiceDialogOpen || assignItemDialogOpen || showSuccessDialog}
                />

                {successData && (
                    <SuccessDialog
                        open={showSuccessDialog}
                        onOpenChange={setShowSuccessDialog}
                        invoiceNo={invoiceNo}
                        saleId={successData.purchaseReturnId}
                        customerName={successData.supplierName}
                        totalAmount={successData.totalAmount}
                        countItems={successData.itemCount}
                        countFull={successData.totalFull}
                        countPcs={successData.totalPcs}
                        totalDiscount={successData.totalDiscount}
                        type="edit"
                        onReturn={() => {
                            setShowSuccessDialog(false);
                            router.get("/purchase-return");
                        }}
                    />
                )}
            </SidebarInset>
        </SidebarProvider>
    );
}
