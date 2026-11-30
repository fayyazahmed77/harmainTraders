// purchase_return/create.tsx
import React, { useState, useMemo, useEffect, useRef } from "react";
import { router } from "@inertiajs/react";
import { toast } from "sonner";
import { SuccessDialog } from "./components/SuccessDialog";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { BreadcrumbItem } from "@/types";
import {
    Trash2, Plus, Minus, CalendarIcon, RotateCcw, FileText,
    Search, ChevronRight, Hash, User as UserIcon,
    ArrowRightLeft, BadgePercent, Calculator, Package, Info, CheckCircle2,
    ArrowDownToLine, Clock, Banknote, Database, ShieldCheck, History, Tags, ListRestart, Building2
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
    useMountAutoFocus,
    scheduleVisibleFocus,
    handleTabJump,
} from "@/hooks/useAutoFocusFlow";

// ───────────────────────────────────────────
const breadcrumbs: BreadcrumbItem[] = [
    { title: "Dashboard", href: "/" },
    { title: "Purchase Return", href: "/purchase-return" },
];

// Style Constants (Professional Modern)
const PREMIUM_ROUNDING = "rounded-xl";
const PREMIUM_ROUNDING_MD = "rounded-md";
const MONO_FONT = "font-mono tracking-tighter";

const SIGNAL_ORANGE = "bg-orange-500 hover:bg-orange-600 text-white shadow-lg shadow-orange-500/20";
const SIGNAL_GREEN = "bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-500/20";
const SIGNAL_RED = "bg-rose-600 hover:bg-rose-700 text-white shadow-lg shadow-rose-500/20";

// Standardizing gradients and surface colors
const PREMIUM_SURFACE = "bg-white dark:bg-zinc-950/50";
const PREMIUM_GRADIENT = "bg-gradient-to-br from-zinc-50 via-white to-zinc-50 dark:from-zinc-900 dark:via-zinc-950 dark:to-zinc-900";
const ACCENT_GRADIENT = "bg-gradient-to-r from-orange-500 to-rose-500";
const CARD_BASE = "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-sm shadow-zinc-200/50 dark:shadow-none";

// ───────────────────────────────────────────
// Types
// ───────────────────────────────────────────
interface Item {
    id: number;
    title: string;
    short_name?: string;
    company?: string;
    trade_price?: number;
    retail?: number;
    retail_tp_diff?: number;
    packing_qty?: number;
    packing_full?: number;
    pcs?: number;
    gst_percent?: number;
    discount?: number;
    stock_1?: number;
    stock_2?: number;
}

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
    // Bonus Fields
    bonus_full: number;
    bonus_pcs: number;
    has_bonus_available?: boolean;
    already_returned_pcs?: number;
    returnable_pcs?: number;
    // Intelligence Fields
    purchase_date?: string;
    purchase_invoice?: string;
    current_stock?: number;
    tp?: number;
    supplier_name?: string;
    salesman?: string;
}

interface Invoice {
    id: number;
    invoice: string;
    date: string;
    net_total: number;
    remaining_amount: number;
    status: string;
    is_fully_returned?: boolean;
    returnable_pcs?: number;
}

interface Account {
    id: number;
    title: string;
    aging_days?: number;
    credit_limit?: number | string;
    saleman_id?: number;
}

interface Props {
    items: Item[];
    accounts: Account[];
    salemans: { id: number; name: string }[];
    purchase?: any;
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

// ───────────────────────────────────────────
// Shared Components
// ───────────────────────────────────────────

const TechLabel = ({ children, icon: Icon, label }: { children: React.ReactNode, icon?: any, label: string }) => (
    <div className="space-y-1">
        <div className="flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-widest text-zinc-500 dark:text-zinc-400 mb-0.5">
            {Icon && <Icon size={10} className="text-zinc-400 dark:text-zinc-500" />}
            {label}
        </div>
        {children}
    </div>
);

const SignalBadge = ({ text, type = 'blue' }: { text: string, type?: 'green' | 'red' | 'orange' | 'blue' }) => {
    const colors = {
        green: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
        red: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
        orange: "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20",
        blue: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
    };
    return (
        <span className={`px-2 py-0.5 ${PREMIUM_ROUNDING_MD} text-[10px] font-black uppercase tracking-tighter border ${colors[type]}`}>
            {text}
        </span>
    );
};

const ItemDetailCard = ({ row }: { row: RowData }) => {
    const packing = row.packing > 0 ? row.packing : 1;
    const mainReturnPcs = (row.full || 0) * packing + (row.pcs || 0);
    const bonusReturnPcs = (row.bonus_full || 0) * packing + (row.bonus_pcs || 0);
    const totalReturnPcs = mainReturnPcs + bonusReturnPcs;
    const currentStockPcs = toNum(row.current_stock);
    const updatedStock = currentStockPcs - totalReturnPcs; // For Purchase Return, stock decreases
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

export default function PurchaseReturnCreatePage({ items, accounts, salemans, purchase, firms }: Props) {
    const scrollContainerRef = React.useRef<HTMLDivElement>(null);
    const [showSuccessDialog, setShowSuccessDialog] = useState(false);
    const [successData, setSuccessData] = useState<any>(null);

    // ── Header state ──────────────────────────
    const [date, setDate] = useState<Date>(new Date());
    const [calOpen, setCalOpen] = useState(false);
    const [invoiceNo, setInvoiceNo] = useState("");
    const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
    const [salesman, setSalesman] = useState<number | null>(null);
    const [accountSearch, setAccountSearch] = useState("");
    const [refundAmount, setRefundAmount] = useState(0);
    const [selectedInvoice, setSelectedInvoice] = useState<(Invoice & { firm_id?: number }) | null>(null);
    const [originalInvoiceNo, setOriginalInvoiceNo] = useState("");
    const [supplierBalance, setSupplierBalance] = useState<number | null>(null);
    const [outstandingBalance, setOutstandingBalance] = useState<number | null>(null);
    const [creditBalance, setCreditBalance] = useState<number | null>(null);
    const [advanceBalance, setAdvanceBalance] = useState<number | null>(null);
    const [extraDiscount, setExtraDiscount] = useState<number>(0);
    const [remarks, setRemarks] = useState<string>("");

    // Firm state
    const defaultFirm = firms?.find(f => f.defult);
    const [selectedFirmId, setSelectedFirmId] = useState<string>(defaultFirm ? defaultFirm.id.toString() : "0");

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

    // ── Bulk Assignment state ────────────────
    const [assignItemDialogOpen, setAssignItemDialogOpen] = useState(false);
    const [assignSearch, setAssignSearch] = useState("");
    const [selectedAssignIds, setSelectedAssignIds] = useState<number[]>([]);
    // Tracks which purchase_id is locked when the user selects from catalog
    const [activeAssignPurchaseId, setActiveAssignPurchaseId] = useState<number | null>(null);
    const [activeAssignInvoiceNo, setActiveAssignInvoiceNo] = useState<string>("");
    const [activeAssignInvoiceDate, setActiveAssignInvoiceDate] = useState<string>("");
    const [supplierItems, setSupplierItems] = useState<any[]>([]);

    // ── Mobile specific states ────────────────
    const [showStickyFooter, setShowStickyFooter] = useState(true);
    const lastScrollY = React.useRef(0);
    const [mobileAccOpen, setMobileAccOpen] = useState(false);
    const [desktopAccOpen, setDesktopAccOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const isSubmittingRef = React.useRef(false);
    const [idempotencyKey, setIdempotencyKey] = useState<string>(() => typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : ('key_' + Date.now() + '_' + Math.random().toString(36).substring(2)));

    useEffect(() => {
        const container = scrollContainerRef.current;
        if (!container) return;

        const handleScroll = () => {
            const currentScrollY = container.scrollTop;
            const scrollHeight = container.scrollHeight;
            const clientHeight = container.clientHeight;

            if (currentScrollY < 10 || currentScrollY + clientHeight >= scrollHeight - 50) {
                setShowStickyFooter(true);
            }
            else if (currentScrollY > lastScrollY.current && currentScrollY > 50) {
                setShowStickyFooter(false);
            } else if (currentScrollY < lastScrollY.current) {
                setShowStickyFooter(true);
            }

            lastScrollY.current = currentScrollY;
        };

        container.addEventListener("scroll", handleScroll, { passive: true });
        return () => container.removeEventListener("scroll", handleScroll);
    }, []);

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
        has_bonus_available: false,
        purchase_date: "",
        purchase_invoice: "",
        current_stock: 0,
        tp: 0,
        supplier_name: "",
    });

    const [rows, setRows] = useState<RowData[]>([getEmptyRow()]);
    const [selectedRowItemId, setSelectedRowItemId] = useState<number | null>(null);
    const [focusedRowId, setFocusedRowId] = useState<number | null>(null);
    const [inventoryContextOpen, setInventoryContextOpen] = useState(false);
    const manifestRef = useRef<HTMLDivElement>(null);

    // Initial state from purchase if present
    useEffect(() => {
        if (purchase) {
            setOriginalInvoiceNo(purchase.invoice);
            const acc = accounts.find(a => a.id === purchase.supplier_id) || null;
            setSelectedAccount(acc);

            if (purchase.items) {
                const loadedRows = purchase.items.map((pi: any) => {
                    const it = pi.item;
                    const packing = toNum(it?.packing_qty || it?.packing_full || 1);
                    return {
                        id: Math.random(),
                        item_id: pi.item_id,
                        item_title: it?.title ?? "",
                        full: 0,
                        pcs: 0,
                        sold_full: toNum(pi.qty_carton),
                        sold_pcs: toNum(pi.qty_pcs),
                        rate: toNum(pi.trade_price),
                        discPercent: toNum(it?.discount ?? 0),
                        discReadOnly: true,
                        amount: 0,
                        packing: packing,
                        bonus_full: 0,
                        bonus_pcs: 0,
                        has_bonus_available: true,
                        purchase_date: purchase.date,
                        purchase_invoice: purchase.invoice,
                        current_stock: toNum(it?.available_stock ?? it?.total_stock_pcs ?? (toNum(it?.stock_1) * packing + toNum(it?.stock_2))),
                        tp: toNum(it?.trade_price),
                        supplier_name: acc?.title ?? "N/A",
                    };
                });
                setRows(loadedRows.length > 0 ? loadedRows : [getEmptyRow()]);
            }
        }
    }, [purchase, accounts]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (manifestRef.current && !manifestRef.current.contains(event.target as Node)) {
                setFocusedRowId(null);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // ── Supplier selection ──────────────────────
    const handleAccountSelect = (picked: SmartAccount | null) => {
        const acc: Account | null = picked
            ? {
                id: picked.id,
                title: picked.title,
                aging_days: picked.aging_days,
                credit_limit: picked.credit_limit ?? undefined,
                saleman_id: picked.saleman_id ?? undefined,
            }
            : null;
        setSelectedAccount(acc);
        setSelectedInvoice(null);
        setOriginalInvoiceNo("");
        setRows([getEmptyRow()]);
        setInvoices([]);
        setSupplierBalance(null);
        setOutstandingBalance(null);
        setCreditBalance(null);
        setAdvanceBalance(null);
        setExtraDiscount(0);

        if (acc) {
            setSalesman(acc.saleman_id ?? null);

            // Fetch Detailed Balances
            fetch(`/account/${acc.id}/detailed-balances`)
                .then(r => r.json())
                .then(data => {
                    setSupplierBalance(toNum(data.previous_balance));
                    setOutstandingBalance(toNum(data.outstanding));
                    setCreditBalance(toNum(data.credit_balance));
                    setAdvanceBalance(toNum(data.advance_balance));
                })
                .catch(console.error);

            fetch(`/purchase-return/supplier/${acc.id}/purchased-items`)
                .then(r => r.json())
                .then(data => { if (Array.isArray(data)) setSupplierItems(data); })
                .catch(console.error);
        }
        setMobileAccOpen(false);
        setDesktopAccOpen(false);
    };

    // ── Invoice logic ──────────────────────────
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

                        const discVal = toNum(pi.discount);
                        const taxVal = toNum(pi.gst_amount);
                        const totalUnits = s_full * packing + s_pcs;
                        const baseAmountForCalc = totalUnits * rate;
                        const discPercent = baseAmountForCalc > 0 ? (discVal / baseAmountForCalc * 100) : 0;
                        const taxableAmountForCalc = baseAmountForCalc - discVal;
                        const taxPercent = taxableAmountForCalc > 0 ? (taxVal / taxableAmountForCalc * 100) : 0;

                        const alreadyReturnedPcs = toNum(pi.already_returned_pcs);
                        const returnablePcs = pi.returnable_pcs !== undefined
                            ? toNum(pi.returnable_pcs)
                            : (s_full * packing + s_pcs) - alreadyReturnedPcs;
                        const returnFull = Math.floor(returnablePcs / packing);
                        const returnPcs = returnablePcs % packing;

                        return {
                            id: Math.random(),
                            item_id: pi.item_id,
                            item_title: it?.title ?? "",
                            full: returnFull,
                            pcs: returnPcs,
                            sold_full: s_full,
                            sold_pcs: s_pcs,
                            rate: rate,
                            discPercent: toNum(pi.discount_percent ?? discPercent),
                            discReadOnly: true,
                            amount: 0,
                            packing: packing,
                            bonus_full: 0,
                            bonus_pcs: 0,
                            has_bonus_available: true,
                            already_returned_pcs: alreadyReturnedPcs,
                            returnable_pcs: returnablePcs,
                            purchase_date: inv.date,
                            purchase_invoice: inv.invoice,
                            current_stock: toNum(it?.available_stock ?? it?.total_stock_pcs ?? (toNum(it?.stock_1) * packing + toNum(it?.stock_2))),
                            tp: toNum(it?.trade_price),
                            supplier_name: selectedAccount?.title ?? "N/A",
                            salesman: pi.salesman_name ?? pi.salesman?.name ?? "N/A",
                        };
                    });
                    setRows(loadedRows.length > 0 ? loadedRows : [getEmptyRow()]);
                    if (loadedRows.length > 0) {
                        setFocusedRowId(loadedRows[0].id);
                        setTimeout(() => focusRowAtIndex(0, "full"), 100);
                    }
                }
            });
    };

    // ── Manual Item selection ──────────────────
    const handleManualItemSelect = (rowId: number, itemId: number) => {
        const found = supplierItems.find((ci: any) => ci.item_id === itemId);
        if (!found) return;

        const it = found.item;
        const packing = toNum(it?.packing_qty || it?.packing_full || 1);

        setRows(prev => prev.map(r => r.id === rowId ? {
            ...r,
            item_id: itemId,
            item_title: it?.title ?? "",
            full: 0,
            pcs: 0,
            sold_full: toNum(found.qty_carton),
            sold_pcs: toNum(found.qty_pcs),
            rate: toNum(found.last_trade_price ?? it?.trade_price ?? 0),
            discPercent: toNum(it?.discount ?? 0),
            discReadOnly: true,
            packing: packing,
            purchase_date: found.date,
            purchase_invoice: found.invoice_no,
            current_stock: toNum(it?.available_stock ?? it?.total_stock_pcs ?? (toNum(it?.stock_1) * packing + toNum(it?.stock_2))),
            tp: toNum(it?.trade_price),
            bonus_full: 0,
            bonus_pcs: 0,
            has_bonus_available: true,
            supplier_name: selectedAccount?.title ?? "N/A",
            salesman: found.salesman_name ?? found.salesman?.name ?? "N/A",
        } : r));
        setFocusedRowId(rowId);
    };

    const toggleAssignSelection = (pi: any) => {
        const id = pi.id;
        setSelectedAssignIds(prev => {
            if (prev.includes(id)) {
                const remaining = prev.filter(x => x !== id);
                if (remaining.length === 0) {
                    setActiveAssignPurchaseId(null);
                    setActiveAssignInvoiceNo("");
                    setActiveAssignInvoiceDate("");
                }
                return remaining;
            } else {
                if (prev.length === 0) {
                    setActiveAssignPurchaseId(pi.purchase_id ?? null);
                    setActiveAssignInvoiceNo(pi.invoice_no ?? "");
                    setActiveAssignInvoiceDate(pi.date ?? "");
                }
                return [...prev, id];
            }
        });
    };

    const handleBulkAddItems = () => {
        const itemsToAdd = (supplierItems ?? []).filter(ci => selectedAssignIds.includes(ci.id));
        const newRows = itemsToAdd.map(pi => {
            const it = pi.item;
            const packing = toNum(it?.packing_qty || it?.packing_full || 1);
            const bAlready = toNum(pi.already_returned_pcs);
            const bReturnable = pi.returnable_pcs !== undefined
                ? toNum(pi.returnable_pcs)
                : (toNum(pi.qty_carton) * packing + toNum(pi.qty_pcs)) - bAlready;
            return {
                id: Math.random(),
                item_id: pi.item_id,
                item_title: it?.title ?? "",
                full: 0,
                pcs: 0,
                sold_full: toNum(pi.qty_carton),
                sold_pcs: toNum(pi.qty_pcs),
                rate: toNum(pi.last_trade_price ?? it?.trade_price ?? 0),
                discPercent: toNum(it?.discount ?? 0),
                discReadOnly: true,
                amount: 0,
                packing: packing,
                bonus_full: 0,
                bonus_pcs: 0,
                has_bonus_available: true,
                already_returned_pcs: bAlready,
                returnable_pcs: bReturnable,
                purchase_date: pi.date,
                purchase_invoice: pi.invoice_no,
                current_stock: toNum(it?.available_stock ?? it?.total_stock_pcs ?? (toNum(it?.stock_1) * packing + toNum(it?.stock_2))),
                tp: toNum(it?.trade_price),
                supplier_name: selectedAccount?.title ?? "N/A",
                salesman: pi.salesman_name ?? pi.salesman?.name ?? "N/A",
            };
        });

        // Auto-assign the source invoice from selected catalog items
        if (activeAssignInvoiceNo && !originalInvoiceNo) {
            setOriginalInvoiceNo(activeAssignInvoiceNo);
            const matchedInvoice = invoices.find(inv => inv.invoice === activeAssignInvoiceNo);
            if (matchedInvoice) {
                setSelectedInvoice(matchedInvoice);
            } else {
                setSelectedInvoice({
                    id: activeAssignPurchaseId ?? 0,
                    invoice: activeAssignInvoiceNo,
                    date: activeAssignInvoiceDate,
                    net_total: 0,
                    remaining_amount: 1,
                    status: 'Pending',
                });
            }
        }

        setRows(p => {
            const cleanRows = p.filter(r => r.item_id);
            const combined = [...newRows, ...cleanRows];
            return combined.length > 0 ? combined : [getEmptyRow()];
        });

        setAssignItemDialogOpen(false);
        setSelectedAssignIds([]);
        setActiveAssignPurchaseId(null);
        setActiveAssignInvoiceNo("");
        setActiveAssignInvoiceDate("");
        setAssignSearch("");
    };

    const initializeWorkspace = () => setRows([getEmptyRow()]);
    const purgeWorkspace = () => setRows([getEmptyRow()]);

    const updateRowQty = (id: number, field: keyof RowData, value: any) => {
        const row = rows.find(r => r.id === id);
        if (!row) return;

        const packing = toNum(row.packing || 1);
        let clampedValue = value;
        let shouldWarn = false;
        let warnMsg = '';

        if (field === 'full' || field === 'pcs') {
            const maxTotalPcs = row.returnable_pcs !== undefined
                ? toNum(row.returnable_pcs)
                : toNum(row.sold_full) * packing + toNum(row.sold_pcs);
            const newFull = field === 'full' ? toNum(value) : toNum(row.full);
            const newPcs  = field === 'pcs'  ? toNum(value) : toNum(row.pcs);
            const currentTotalPcs = newFull * packing + newPcs;

            if (maxTotalPcs > 0 && currentTotalPcs > maxTotalPcs) {
                shouldWarn = true;
                warnMsg = `Cannot exceed returnable qty (${maxTotalPcs} pcs) for ${row.item_title}.`;
                if (field === 'full') {
                    clampedValue = Math.floor(maxTotalPcs / packing);
                } else {
                    clampedValue = Math.max(0, maxTotalPcs - (toNum(row.full) * packing));
                }
            }
        }

        if (field === 'bonus_full' || field === 'bonus_pcs') {
            const maxBonus = row.returnable_pcs !== undefined
                ? toNum(row.returnable_pcs)
                : toNum(row.sold_full) * packing + toNum(row.sold_pcs);
            const newBFull = field === 'bonus_full' ? toNum(value) : toNum(row.bonus_full);
            const newBPcs  = field === 'bonus_pcs'  ? toNum(value) : toNum(row.bonus_pcs);
            const currentBonus = newBFull * packing + newBPcs;

            if (maxBonus > 0 && currentBonus > maxBonus) {
                shouldWarn = true;
                warnMsg = `Bonus qty cannot exceed returnable qty (${maxBonus} pcs) for ${row.item_title}.`;
                if (field === 'bonus_full') {
                    clampedValue = Math.floor(maxBonus / packing);
                } else {
                    clampedValue = Math.max(0, maxBonus - (toNum(row.bonus_full) * packing));
                }
            }
        }

        if (shouldWarn) {
            toast.warning(warnMsg, { duration: 3000 });
        }

        setRows(prev => prev.map(r => r.id === id ? { ...r, [field]: clampedValue } : r));
    };

    // Alias for non-qty field updates (rate, disc, etc.)
    const updateRow = (id: number, field: keyof RowData, value: any) => {
        if (['full', 'pcs', 'bonus_full', 'bonus_pcs'].includes(field as string)) {
            updateRowQty(id, field, value);
        } else {
            setRows(prev => prev.map(r => r.id !== id ? r : { ...r, [field]: value }));
        }
    };

    // ── Filtering logic ────────────────────────
    const filteredInvoices = useMemo(() => {
        const q = invoiceSearch.toLowerCase();
        return invoices.filter(inv =>
            inv.invoice.toLowerCase().includes(q) ||
            inv.date.toLowerCase().includes(q) ||
            inv.net_total.toString().includes(q)
        );
    }, [invoices, invoiceSearch]);

    const filteredSupplierItems = useMemo(() => {
        const sorted = [...(supplierItems ?? [])].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        return sorted.filter(ci =>
            !assignSearch ||
            ci.item?.title.toLowerCase().includes(assignSearch.toLowerCase()) ||
            ci.invoice_no?.toLowerCase().includes(assignSearch.toLowerCase())
        );
    }, [supplierItems, assignSearch]);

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
        rows,
        isModalOpen:
            invoiceDialogOpen ||
            assignItemDialogOpen ||
            desktopAccOpen ||
            mobileAccOpen ||
            showSuccessDialog ||
            inventoryContextOpen ||
            calOpen,
        onRowFocus: (row) => {
            setFocusedRowId(row.id);
        },
    });

    // Auto-focus flow refs: Step 1 (Supplier Designation) -> Step 2 (Source Invoice -> First Row Full Qty)
    const desktopAccountTriggerRef = useRef<HTMLButtonElement>(null);
    const mobileAccountTriggerRef = useRef<HTMLButtonElement>(null);
    const sourceInvoiceBtnRef = useRef<HTMLButtonElement>(null);
    const desktopFirstAssignBtnRef = useRef<HTMLButtonElement>(null);

    useMountAutoFocus([desktopAccountTriggerRef, mobileAccountTriggerRef]);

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

    const handleExtraDiscountChange = (val: number) => {
        if (val < 0) return;
        if (val > totals.net) {
            toast.warning("Extra discount cannot exceed return total.");
            setExtraDiscount(totals.net);
            return;
        }
        setExtraDiscount(val);
    };

    // ── Save ──────────────────────────────────
    const handleSave = () => {
        if (isSubmittingRef.current) return;

        const rowCount = rows.filter(r => r.item_id !== null).length;
        const validRows = rowsWithAmount.filter(r => r.item_id !== null && (r.full > 0 || r.pcs > 0));

        if (!selectedAccount) { alert("Please identify the supplier first."); return; }
        if (rowCount === 0) { alert("Please assign items to the manifest before executing return."); return; }
        if (validRows.length === 0) { alert("Please enter return quantities for the assigned items."); return; }

        isSubmittingRef.current = true;
        setIsSaving(true);

        const payload = {
            idempotency_key: idempotencyKey,
            date: date.toISOString().split('T')[0],
            invoice: invoiceNo,
            original_invoice: originalInvoiceNo,
            supplier_id: selectedAccount.id,
            previous_balance: toNum(supplierBalance),
            salesman_id: salesman,
            firm_id: selectedFirmId && selectedFirmId !== "0" ? Number(selectedFirmId) : null,
            no_of_items: validRows.length,
            gross_total: totals.gross,
            discount_total: totals.disc,
            net_total: totals.net,
            extra_discount: extraDiscount,
            paid_amount: refundAmount,
            remaining_amount: totals.net - extraDiscount - refundAmount,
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
        };

        const resetForm = () => {
            setRows([getEmptyRow()]);
            setSelectedAccount(null);
            setAccountSearch("");
            setRefundAmount(0);
            setExtraDiscount(0);
            setSelectedInvoice(null);
            setOriginalInvoiceNo("");
            setSupplierBalance(0);
            setOutstandingBalance(null);
            setCreditBalance(null);
            setAdvanceBalance(null);
            setRemarks("");
            setIdempotencyKey(typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : ('key_' + Date.now() + '_' + Math.random().toString(36).substring(2)));
        };

        router.post("/purchase-return", payload, {
            onSuccess: (page) => {
                isSubmittingRef.current = false;
                setIsSaving(false);
                const flashError = (page.props as any)?.flash?.error;
                if (flashError) {
                    return;
                }
                const id = (page.props as any).id || (page.props as any).flash?.id;
                
                setSuccessData({
                    supplierName: selectedAccount?.title || "Supplier",
                    totalAmount: totals.net - extraDiscount,
                    itemCount: validRows.length,
                    totalFull: validRows.reduce((acc, r) => acc + toNum(r.full), 0),
                    totalPcs: validRows.reduce((acc, r) => acc + toNum(r.pcs), 0),
                    totalDiscount: totals.disc,
                    purchaseReturnId: id,
                });
                resetForm();
                setShowSuccessDialog(true);
            },
            onError: () => {
                isSubmittingRef.current = false;
                setIsSaving(false);
            },
            onFinish: () => {
                isSubmittingRef.current = false;
                setIsSaving(false);
            }
        });
    };

    return (
        <SidebarProvider defaultOpen={false} style={{ "--sidebar-width": "16rem", "--header-height": "3.5rem" } as React.CSSProperties}>
            <AppSidebar variant="inset" />
            <SidebarInset className="bg-zinc-50 dark:bg-zinc-950 overflow-hidden flex flex-col h-screen">
                <SiteHeader breadcrumbs={breadcrumbs} />

                <main ref={scrollContainerRef} className="flex-1 overflow-auto md:overflow-hidden p-2.5 md:p-3.5 flex flex-col md:flex-row gap-3 xl:gap-4 scroll-smooth">

                    {/* ── WORKSPACE ── */}
                    <div className="flex-1 flex flex-col gap-2.5 xl:gap-3 md:overflow-hidden min-w-0">

                        {/* Mobile Header (Control Deck) */}
                        <div className="md:hidden space-y-3">
                            <Card className={`p-3 ${PREMIUM_GRADIENT} border border-zinc-200 dark:border-zinc-800 ${PREMIUM_ROUNDING_MD} space-y-3 shadow-lg shadow-zinc-200/50 dark:shadow-none`}>
                                <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-800 pb-2">
                                    <div className="space-y-0.5">
                                        <div className="text-[9px] uppercase font-black text-zinc-400 dark:text-zinc-500 tracking-widest">Registry ID</div>
                                        <div className="text-xs font-black text-orange-600 font-mono tracking-tighter uppercase">{invoiceNo || "AUTO-GEN"}</div>
                                    </div>
                                    <div className="text-right space-y-0.5">
                                        <div className="text-[9px] uppercase font-black text-zinc-400 dark:text-zinc-500 tracking-widest text-right">Return Date</div>
                                        <div className="text-xs font-black text-zinc-800 dark:text-zinc-100 flex items-center justify-end gap-1.5 leading-none">
                                            <CalendarIcon size={11} className="text-zinc-400" />
                                            {fmtDate(date.toISOString())}
                                        </div>
                                    </div>
                                </div>

                                <TechLabel label="Supplier Designation" icon={UserIcon}>
                                    <div className="relative">
                                        <SmartAccountTrigger
                                            ref={mobileAccountTriggerRef}
                                            value={selectedAccount ? { id: selectedAccount.id, title: selectedAccount.title } : null}
                                            onClick={() => setDesktopAccOpen(true)}
                                            onClear={() => handleAccountSelect(null)}
                                            onKeyDown={(e) => handleTabJump(e, [sourceInvoiceBtnRef, desktopFirstAssignBtnRef])}
                                            placeholder="Identify Supplier..."
                                            className={`w-full h-9 ${PREMIUM_ROUNDING_MD} font-black text-xs uppercase tracking-tighter bg-zinc-50 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 hover:border-orange-500 shadow-sm`}
                                        />
                                        {supplierBalance !== null && (
                                            <div className="mt-1 flex items-center justify-end">
                                                <span className={`text-[9px] font-black ${toNum(supplierBalance) <= 0 ? "text-sky-500" : "text-rose-500"} bg-white dark:bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-800`}>
                                                    {toNum(supplierBalance) < 0 ? `Advance Rs ${Math.abs(toNum(supplierBalance)).toLocaleString()}` : fmtBalance(supplierBalance, true)}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </TechLabel>

                                <div className="grid grid-cols-2 gap-2.5">
                                    <TechLabel label="Registry No" icon={Hash}>
                                        <Input value={invoiceNo} onChange={e => setInvoiceNo(e.target.value)} className={`h-8 border-zinc-200 dark:border-zinc-700 font-black text-xs tracking-[0.2em] bg-zinc-50 dark:bg-zinc-800 ${PREMIUM_ROUNDING_MD} text-orange-600 focus-visible:ring-orange-500 shadow-sm`} />
                                    </TechLabel>
                                    <TechLabel label="Ref Invoice" icon={FileText}>
                                        <Input value={originalInvoiceNo} onChange={e => setOriginalInvoiceNo(e.target.value)} className={`h-8 border-zinc-200 dark:border-zinc-700 font-bold text-xs bg-zinc-50 dark:bg-zinc-800 ${PREMIUM_ROUNDING_MD} focus-visible:ring-zinc-500 shadow-sm`} />
                                    </TechLabel>
                                </div>
                            </Card>
                        </div>

                        {/* Control Header (Desktop Only) */}
                        <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.4 }} className="hidden md:block min-w-0">
                            <Card className={`p-2.5 xl:p-3 ${CARD_BASE} ${PREMIUM_ROUNDING_MD} grid grid-cols-12 gap-2.5 xl:gap-3 items-end relative overflow-hidden`}>
                                <div className={`absolute top-0 left-0 w-1.5 h-full ${ACCENT_GRADIENT}`} />

                                <div className="col-span-2">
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

                                <div className="col-span-3">
                                    <TechLabel label="Supplier Designation" icon={UserIcon}>
                                        <SmartAccountTrigger
                                            ref={desktopAccountTriggerRef}
                                            value={selectedAccount ? { id: selectedAccount.id, title: selectedAccount.title } : null}
                                            onClick={() => setDesktopAccOpen(true)}
                                            onClear={() => handleAccountSelect(null)}
                                            onKeyDown={(e) => handleTabJump(e, [sourceInvoiceBtnRef, desktopFirstAssignBtnRef])}
                                            placeholder="Identify Supplier..."
                                            className={`w-full h-8 ${PREMIUM_ROUNDING_MD} font-black text-xs uppercase tracking-tighter bg-zinc-50 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 hover:border-orange-500`}
                                        />
                                    </TechLabel>
                                </div>

                                <div className="col-span-2">
                                    <TechLabel label="Ref Invoice" icon={FileText}>
                                        <Input value={originalInvoiceNo} onChange={e => setOriginalInvoiceNo(e.target.value)} className={`h-8 border-zinc-200 dark:border-zinc-700 font-bold text-xs bg-zinc-50 dark:bg-zinc-800 ${PREMIUM_ROUNDING_MD} focus-visible:ring-zinc-500`} />
                                    </TechLabel>
                                </div>

                                <div className="col-span-2">
                                    <TechLabel label="Salesman" icon={Clock}>
                                        <Input value={salesman ?? ""} onChange={e => setSalesman(toNum(e.target.value) || null)} className={`h-8 border-zinc-200 dark:border-zinc-700 font-bold text-xs bg-zinc-50 dark:bg-zinc-800 ${PREMIUM_ROUNDING_MD} focus-visible:ring-zinc-500`} />
                                    </TechLabel>
                                </div>

                                <div className="col-span-3">
                                    <TechLabel label="Registry No" icon={Hash}>
                                        <Input value={invoiceNo} onChange={e => setInvoiceNo(e.target.value)} className={`h-8 border-zinc-200 dark:border-zinc-700 font-black text-xs tracking-[0.2em] bg-zinc-50 dark:bg-zinc-800 ${PREMIUM_ROUNDING_MD} text-orange-600 focus-visible:ring-orange-500`} />
                                    </TechLabel>
                                </div>
                            </Card>
                        </motion.div>

                        {/* Transaction Bar / Action Deck */}
                        <AnimatePresence>
                            {selectedAccount && (
                                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                                    <div className="pb-0">
                                        <Card className={`p-0 ${PREMIUM_GRADIENT} ${PREMIUM_ROUNDING_MD} border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden relative group`}>
                                            <div className={`absolute inset-0 opacity-[0.03] dark:opacity-10 ${ACCENT_GRADIENT}`} style={{ mixBlendMode: 'overlay' }} />
                                            <div className="flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-zinc-100 dark:divide-zinc-800 relative z-10 font-mono">
                                                <div className="flex-1 flex items-center p-2.5">
                                                    <button ref={sourceInvoiceBtnRef} onClick={openInvoiceDialog} className={`flex items-center gap-2.5 px-2.5 py-1 border border-zinc-200 dark:border-zinc-800 ${PREMIUM_ROUNDING_MD} bg-zinc-50 dark:bg-zinc-800 hover:border-orange-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/50 transition-all group`}>
                                                        <div className="flex flex-col items-start leading-none uppercase">
                                                            <span className="text-[8px] font-black text-zinc-400 dark:text-zinc-500 group-hover:text-orange-500 transition-colors tracking-widest leading-none mb-0.5">Source Document</span>
                                                            <span className="text-[10px] font-black text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                                                                {selectedInvoice ? selectedInvoice.invoice : "SELECT SOURCE INVOICE"}
                                                                <ArrowRightLeft size={10} className="text-orange-500" />
                                                            </span>
                                                        </div>
                                                    </button>
                                                </div>

                                                {selectedInvoice && (
                                                    <>
                                                        <div className="p-2.5 px-4 flex flex-col justify-center">
                                                            <div className="text-[8px] uppercase font-black text-zinc-400 tracking-widest mb-0.5">Registry Date</div>
                                                            <div className="text-xs font-black text-zinc-800 dark:text-zinc-200 italic">{fmtDate(selectedInvoice.date)}</div>
                                                        </div>
                                                        <div className="p-2.5 px-4 flex flex-col justify-center bg-zinc-50/50 dark:bg-zinc-900/50">
                                                            <div className="text-[8px] uppercase font-black text-zinc-400 tracking-widest mb-0.5">Net Exposure</div>
                                                            <div className="text-xs font-black text-orange-600">Rs {toNum(selectedInvoice.net_total).toLocaleString()}</div>
                                                        </div>
                                                    </>
                                                )}

                                                <div className="flex items-center gap-2 px-3 py-2 md:py-0">
                                                    <Button onClick={openInvoiceDialog} className="h-8 px-4 bg-zinc-900 hover:bg-black text-white rounded-md font-black text-[9px] uppercase tracking-widest transition-all">
                                                        Search Registry
                                                    </Button>
                                                </div>
                                            </div>
                                        </Card>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Item Manifest */}
                        <Card className={`flex-1 flex flex-col ${CARD_BASE} ${PREMIUM_ROUNDING_MD} overflow-hidden shadow-2xl shadow-black/5 min-h-0 p-0`}>
                            <div className="hidden md:grid grid-cols-12 gap-2 bg-zinc-900 dark:bg-black text-[9px] font-black uppercase tracking-[0.2em] text-zinc-400 px-2 py-2 items-center border-b border-zinc-800 shrink-0">
                                <div className="col-span-4 flex items-center gap-2">
                                    <Database size={11} className="text-orange-500" />
                                    Entity Designation
                                </div>
                                <div className="col-span-1 text-center bg-zinc-800/50 py-0.5 rounded">Full</div>
                                <div className="col-span-1 text-center bg-zinc-800/50 py-0.5 rounded">Pcs</div>
                                <div className="col-span-1 text-center bg-emerald-950/30 text-emerald-500 py-0.5 rounded">B.Full</div>
                                <div className="col-span-1 text-center bg-emerald-950/30 text-emerald-500 py-0.5 rounded">B.Pcs</div>
                                <div className="col-span-1 text-right pr-2">Rate</div>
                                <div className="col-span-1 text-right pr-2">Disc%</div>
                                <div className="col-span-2 text-right pr-4 flex items-center justify-end gap-2 text-white">
                                    Sub Total
                                    <Plus size={13} className="cursor-pointer hover:text-orange-500" onClick={() => setRows(p => [getEmptyRow(), ...p])} />
                                </div>
                            </div>

                            <div className="flex-1 overflow-auto bg-white/50 dark:bg-transparent min-h-0 custom-scrollbar" ref={manifestRef}>
                                <AnimatePresence initial={false}>
                                    {rows.map((row, idx) => {
                                        const rowAmount = rowsWithAmount.find(r => r.id === row.id) || { amount: 0 };
                                        const isActiveRow = selectedRowId === row.id || focusedRowId === row.id;
                                        return (
                                            <motion.div
                                                key={row.id}
                                                ref={setRowRef(row.id)}
                                                initial={{ opacity: 0, x: -10 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                exit={{ opacity: 0, x: 10 }}
                                                className={`grid grid-cols-1 md:grid-cols-12 gap-2 px-2 py-1.5 border-b items-center group transition-colors relative ${
                                                    isActiveRow
                                                        ? "bg-orange-50/80 dark:bg-orange-950/25 border-orange-200 dark:border-orange-900/60 shadow-[inset_4px_0_0_0_#f97316]"
                                                        : "border-zinc-100 dark:border-zinc-800/50 hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30"
                                                }`}
                                                onClick={() => selectRow(row)}
                                            >

                                                {/* Entity Selection */}
                                                <div className="md:col-span-4 pr-2">
                                                    {!row.item_id ? (
                                                        <Button ref={idx === 0 ? desktopFirstAssignBtnRef : undefined} variant="ghost" className={`h-7 w-full justify-start text-[9px] font-black uppercase tracking-tighter border-dashed border-zinc-300 dark:border-zinc-700 hover:border-orange-500 hover:bg-orange-500/5 focus-visible:ring-2 focus-visible:ring-orange-500/50 ${PREMIUM_ROUNDING_MD}`}
                                                            onClick={() => setAssignItemDialogOpen(true)} disabled={!selectedAccount}>
                                                            <Plus size={11} className="mr-1.5 text-orange-500" />
                                                            Assign Item to Position
                                                        </Button>
                                                    ) : (
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-[9px] font-mono text-zinc-400 w-4">{idx + 1}.</span>
                                                            <div className="flex-1">
                                                                <Input value={row.item_title} readOnly placeholder="Identify Entity..."
                                                                    className={`h-7 text-xs font-black uppercase tracking-tight bg-transparent border-transparent group-hover:bg-zinc-100 dark:group-hover:bg-zinc-800/50 focus:bg-white dark:focus:bg-zinc-800 transition-all ${row.item_id ? 'text-zinc-900 dark:text-white' : 'text-zinc-400'}`} />
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="grid grid-cols-4 md:col-span-4 gap-1 md:gap-1 px-1">
                                                    <div className="flex flex-col md:block">
                                                        <label className="md:hidden text-[8px] font-black uppercase text-zinc-500 mb-0.5">Full</label>
                                                        <Input
                                                            ref={setCellRef(row.id, "full")}
                                                            type="number"
                                                            value={row.full || ""}
                                                            onFocus={() => selectRow(row)}
                                                            onKeyDown={(e) => handleCellKeyDown(e, idx, "full")}
                                                            onChange={e => updateRow(row.id, 'full', toNum(e.target.value))}
                                                            className="h-7 text-center font-mono font-bold text-xs border-gray-200 dark:border-gray-700 focus:border-zinc-300 dark:focus:border-zinc-700 focus:bg-white dark:focus:bg-zinc-800"
                                                        />
                                                    </div>
                                                    <div className="flex flex-col md:block">
                                                        <label className="md:hidden text-[8px] font-black uppercase text-zinc-500 mb-0.5">Pcs</label>
                                                        <Input
                                                            ref={setCellRef(row.id, "pcs")}
                                                            type="number"
                                                            value={row.pcs || ""}
                                                            onFocus={() => selectRow(row)}
                                                            onKeyDown={(e) => handleCellKeyDown(e, idx, "pcs")}
                                                            onChange={e => updateRow(row.id, 'pcs', toNum(e.target.value))}
                                                            className="h-7 text-center font-mono font-bold text-xs border-gray-200 dark:border-gray-700 focus:border-zinc-300 dark:focus:border-zinc-700 focus:bg-white dark:focus:bg-zinc-800"
                                                        />
                                                    </div>
                                                    <div className="flex flex-col md:block">
                                                        <label className="md:hidden text-[8px] font-black uppercase text-emerald-600 mb-0.5">B.Full</label>
                                                        <Input
                                                            ref={setCellRef(row.id, "bonus_full")}
                                                            type="number"
                                                            value={row.bonus_full || ""}
                                                            onFocus={() => selectRow(row)}
                                                            onKeyDown={(e) => handleCellKeyDown(e, idx, "bonus_full")}
                                                            onChange={e => updateRow(row.id, 'bonus_full', toNum(e.target.value))}
                                                            className="h-7 text-center font-mono font-bold text-xs text-emerald-600 border-gray-200 dark:border-gray-700 focus:border-emerald-500/30"
                                                        />
                                                    </div>
                                                    <div className="flex flex-col md:block">
                                                        <label className="md:hidden text-[8px] font-black uppercase text-emerald-600 mb-0.5">B.Pcs</label>
                                                        <Input
                                                            ref={setCellRef(row.id, "bonus_pcs")}
                                                            type="number"
                                                            value={row.bonus_pcs || ""}
                                                            onFocus={() => selectRow(row)}
                                                            onKeyDown={(e) => handleCellKeyDown(e, idx, "bonus_pcs")}
                                                            onChange={e => updateRow(row.id, 'bonus_pcs', toNum(e.target.value))}
                                                            className="h-7 text-center font-mono font-bold text-xs text-emerald-600 border-gray-200 dark:border-gray-700 focus:border-emerald-500/30"
                                                        />
                                                    </div>
                                                </div>

                                                {/* Financials */}
                                                <div className="md:col-span-1 px-1">
                                                    <label className="md:hidden text-[8px] font-black uppercase text-zinc-500 mb-0.5 text-right block">Rate</label>
                                                    <Input
                                                        ref={setCellRef(row.id, "rate")}
                                                        type="number"
                                                        value={row.rate || ""}
                                                        onFocus={() => selectRow(row)}
                                                        onKeyDown={(e) => handleCellKeyDown(e, idx, "rate")}
                                                        onChange={e => updateRow(row.id, 'rate', toNum(e.target.value))}
                                                        className="h-7 text-right font-mono font-bold text-xs bg-transparent border-gray-200 dark:border-gray-700 focus:border-zinc-300 dark:focus:border-zinc-700"
                                                    />
                                                </div>
                                                <div className="md:col-span-1 px-1">
                                                    <label className="md:hidden text-[8px] font-black uppercase text-zinc-500 mb-0.5 text-right block">Disc%</label>
                                                    <Input
                                                        ref={setCellRef(row.id, "disc")}
                                                        type="number"
                                                        value={row.discPercent || ""}
                                                        readOnly={row.discReadOnly}
                                                        onFocus={() => selectRow(row)}
                                                        onKeyDown={(e) => handleCellKeyDown(e, idx, "disc")}
                                                        onChange={e => updateRow(row.id, 'discPercent', toNum(e.target.value))}
                                                        className={`h-7 text-right font-mono font-bold text-xs bg-transparent border-gray-200 dark:border-gray-700 ${row.discReadOnly ? 'opacity-50 cursor-not-allowed' : 'focus:border-zinc-300 dark:focus:border-zinc-700'}`}
                                                    />
                                                </div>

                                                {/* Subtotal & Action */}
                                                <div className="col-span-2 flex items-center justify-end gap-1.5 pr-3">
                                                    <div className="text-right">
                                                        <span className={`text-[11px] font-black font-mono transition-all duration-300 ${rowAmount.amount > 0 ? 'text-zinc-900 dark:text-zinc-100' : 'text-zinc-300 dark:text-zinc-700'}`}>
                                                            {rowAmount.amount.toLocaleString()}
                                                        </span>
                                                    </div>
                                                    {row.item_id && (
                                                        <Button variant="ghost" size="icon"
                                                            title="Inventory Context"
                                                            className="h-6 w-6 text-blue-400 hover:text-blue-500 hover:bg-blue-500/10 transition-all rounded-full opacity-0 group-hover:opacity-100"
                                                            onClick={(e) => { e.stopPropagation(); setFocusedRowId(row.id); setInventoryContextOpen(true); }}>
                                                            <Info size={11} />
                                                        </Button>
                                                    )}
                                                    <Button variant="ghost" size="icon" className="h-6 w-6 text-zinc-400 hover:text-red-500 hover:bg-red-500/10 transition-all rounded-full opacity-0 group-hover:opacity-100"
                                                        onClick={(e) => { e.stopPropagation(); setRows(p => p.filter(r => r.id !== row.id).length === 0 ? [getEmptyRow()] : p.filter(r => r.id !== row.id)); }}>
                                                        <Trash2 size={11} />
                                                    </Button>
                                                </div>
                                            </motion.div>
                                        );
                                    })}
                                </AnimatePresence>
                                {rows.length === 0 && (
                                    <div className="py-16 text-center space-y-3">
                                        <div className="bg-zinc-100 dark:bg-zinc-900 w-10 h-10 rounded-xl flex items-center justify-center mx-auto text-zinc-400">
                                            <Calculator size={20} />
                                        </div>
                                        <div className="text-[11px] font-black text-zinc-400 uppercase tracking-widest">Manifest Empty</div>
                                    </div>
                                )}
                            </div>

                            {/* Workspace Controls */}
                            <div className="p-2 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/30 flex items-center gap-2 shrink-0">
                                <Button variant="outline" size="sm" onClick={initializeWorkspace} className={`h-7 text-[9px] font-black uppercase tracking-widest ${PREMIUM_ROUNDING_MD} bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 px-2.5`}>
                                    <Plus size={11} className="mr-1.5 text-orange-500" />
                                    Initialize Item Position
                                </Button>
                                <Button variant="outline" size="sm" onClick={() => setAssignItemDialogOpen(true)} disabled={!selectedAccount} className={`h-7 text-[9px] font-black uppercase tracking-widest ${PREMIUM_ROUNDING_MD} bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 px-2.5`}>
                                    <Package size={11} className="mr-1.5 text-orange-500" />
                                    Assign Item (Bulk)
                                </Button>
                                <Button variant="outline" size="sm" onClick={purgeWorkspace} className={`h-7 text-[9px] font-black uppercase tracking-widest ${PREMIUM_ROUNDING_MD} bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-rose-500 hover:bg-rose-50 hover:text-rose-600 px-2.5`}>
                                    <RotateCcw size={11} className="mr-1.5" />
                                    Purge Workspace
                                </Button>
                            </div>

                            {/* Purchase Detail Cards (Context Registry) - Desktop */}
                            {rowsWithAmount.some(r => r.item_id && r.id === focusedRowId) && (
                                <div className="p-2.5 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/30 dark:bg-zinc-900/10 shrink-0">
                                    <div className="flex items-center gap-1.5 mb-1.5 px-1">
                                        <Info size={13} className="text-orange-500" />
                                        <span className="text-[9px] font-black uppercase text-zinc-500 tracking-[0.2em]">Active Item Intelligence</span>
                                    </div>
                                    <div className="w-full">
                                        {rowsWithAmount.filter(r => r.item_id && r.id === focusedRowId).map((row) => (
                                            <ItemDetailCard key={row.id} row={row} />
                                        ))}
                                    </div>
                                </div>
                            )}
                        </Card>


                    </div>

                    {/* ── FINANCIAL AUDITOR (Sidebar) ── */}
                    <div className="w-full lg:w-72 xl:w-76 gap-2.5 md:h-full md:flex md:flex-col min-w-0 shrink-0">
                        <Card className={`p-0 ${PREMIUM_GRADIENT} ${PREMIUM_ROUNDING_MD} border-zinc-200 dark:border-zinc-800 shadow-md flex-1 flex flex-col justify-between relative overflow-hidden group/auditor max-h-full min-h-0`}>
                            <div className="absolute top-0 right-0 p-3 opacity-[0.02] text-zinc-900 dark:text-white pointer-events-none">
                                <Calculator size={90} />
                            </div>

                            <div className="overflow-y-auto min-h-0 custom-scrollbar p-3 flex-1 space-y-2.5">
                                <div className="border-b border-zinc-200 dark:border-zinc-800 pb-2">
                                    <h3 className="text-[9px] font-black uppercase tracking-[0.3em] text-zinc-500 dark:text-zinc-500 mb-2 flex items-center gap-1.5">
                                        <Calculator size={11} className="text-orange-500" />
                                        Valuation Protocol
                                    </h3>
                                    <div className="space-y-1.5">
                                        <div className="flex justify-between items-end">
                                            <span className="text-[9px] uppercase font-bold text-zinc-400">Return Subtotal</span>
                                            <span className="text-xs font-black font-mono tracking-tighter text-zinc-900 dark:text-white">
                                                {totals.net.toLocaleString()}
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-end border-b border-zinc-100 dark:border-zinc-800 pb-1.5">
                                            <span className="text-[9px] uppercase font-bold text-zinc-400">Discount Delta</span>
                                            <span className="text-xs font-black font-mono tracking-tighter text-rose-600">
                                                -{totals.disc.toLocaleString()}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-2.5">
                                    <TechLabel label="Extra Discount" icon={BadgePercent}>
                                        <div className="relative">
                                            <Input type="number" value={extraDiscount || ""} onChange={e => handleExtraDiscountChange(toNum(e.target.value))}
                                                className={`h-8 bg-zinc-50 dark:bg-white/5 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white font-bold text-xs px-3 ${PREMIUM_ROUNDING_MD} focus-visible:ring-orange-500`} placeholder="0.00" />
                                        </div>
                                    </TechLabel>

                                    <div className="bg-zinc-900 dark:bg-black p-2.5 rounded-lg border border-zinc-800 shadow-inner group/net">
                                        <div className="text-[8px] uppercase font-black text-zinc-500 tracking-[0.2em] mb-0.5 group-hover/net:text-orange-500 transition-colors">Net Return Amount</div>
                                        <div className="text-2xl font-black text-white font-mono tracking-tighter flex items-baseline gap-1">
                                            <span className="text-sm opacity-30 font-sans">Rs</span>
                                            {(totals.net - extraDiscount).toLocaleString()}
                                        </div>
                                    </div>

                                    <div className="h-px bg-zinc-100 dark:bg-zinc-800" />

                                    {/* Supplier Ledger Breakdown */}
                                    {supplierBalance !== null && (
                                        <div className="bg-zinc-900 dark:bg-black rounded-lg border border-zinc-800 overflow-hidden">
                                            <div className="px-2.5 py-1 border-b border-zinc-800">
                                                <span className="text-[8px] font-black uppercase tracking-[0.2em] text-zinc-500">Supplier Ledger</span>
                                            </div>
                                            <div className="px-2.5 py-1.5 space-y-0.5">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-[8px] font-black uppercase tracking-widest text-zinc-500">Prev Balance</span>
                                                    <span className={`text-[9px] font-black ${toNum(supplierBalance) >= 0 ? 'text-rose-400' : 'text-sky-400'}`}>
                                                        {toNum(supplierBalance) < 0
                                                            ? `Rs ${Math.abs(toNum(supplierBalance)).toLocaleString()} (Adv)`
                                                            : fmtBalance(supplierBalance, true)}
                                                    </span>
                                                </div>
                                                {outstandingBalance !== null && toNum(outstandingBalance) > 0 && (
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-[8px] font-black uppercase tracking-widest text-zinc-500">Payable</span>
                                                        <span className="text-[9px] font-black text-rose-400">Rs {toNum(outstandingBalance).toLocaleString()}</span>
                                                    </div>
                                                )}
                                                {creditBalance !== null && toNum(creditBalance) > 0 && (
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-[8px] font-black uppercase tracking-widest text-zinc-500">Credit</span>
                                                        <span className="text-[9px] font-black text-emerald-400">Rs {toNum(creditBalance).toLocaleString()}</span>
                                                    </div>
                                                )}
                                                {advanceBalance !== null && toNum(advanceBalance) > 0 && (
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-[8px] font-black uppercase tracking-widest text-zinc-500">Advance</span>
                                                        <span className="text-[9px] font-black text-sky-400">Rs {toNum(advanceBalance).toLocaleString()}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    <div className="h-px bg-zinc-100 dark:bg-zinc-800" />

                                    <div className="grid grid-cols-2 gap-2.5">
                                        <div className="space-y-0.5">
                                            <div className="text-[8px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">
                                                {toNum(supplierBalance) < 0 ? 'Advance Paid' : 'Previous Balance'}
                                            </div>
                                            <div className={`text-[11px] font-bold font-mono tracking-tighter ${toNum(supplierBalance) < 0 ? 'text-sky-500' : 'text-zinc-800 dark:text-zinc-100'}`}>
                                                {toNum(supplierBalance) < 0
                                                    ? `Rs ${Math.abs(toNum(supplierBalance)).toLocaleString()}`
                                                    : fmtBalance(supplierBalance, true)}
                                            </div>
                                        </div>
                                        <div className="space-y-0.5 text-right">
                                            <div className="text-[8px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">
                                                New Balance
                                            </div>
                                            {(() => {
                                                const newBal = toNum(supplierBalance) - (totals.net - extraDiscount) + refundAmount;
                                                return (
                                                    <div className={`text-[11px] font-bold font-mono tracking-tighter ${newBal < 0 ? 'text-sky-500' : 'text-zinc-800 dark:text-zinc-100'}`}>
                                                        {newBal < 0
                                                            ? `Rs ${Math.abs(newBal).toLocaleString()} (Adv)`
                                                            : fmtBalance(newBal, true)}
                                                    </div>
                                                );
                                            })()}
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
                                        <div className="relative group/refund">
                                            <Input type="number" value={refundAmount || ""} onChange={e => setRefundAmount(toNum(e.target.value))}
                                                className={`h-8 font-mono font-black text-sm tracking-tighter pl-9 bg-white/50 dark:bg-zinc-950/50 border-zinc-200 dark:border-zinc-800 ${PREMIUM_ROUNDING_MD} text-orange-600 transition-all focus:ring-2 focus:ring-orange-500/20`} placeholder="0.00" />
                                            <div className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within/refund:text-orange-500 transition-colors">
                                                <ArrowDownToLine size={14} />
                                            </div>
                                        </div>
                                    </TechLabel>

                                    <TechLabel label="Admin Remarks" icon={Info}>
                                        <Input value={remarks} onChange={e => setRemarks(e.target.value)} className="h-8 text-xs" placeholder="Memo..." />
                                    </TechLabel>
                                </div>
                            </div>

                            {/* Action Buttons - Pinned Sticky Footer */}
                            <div className="p-2.5 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shrink-0 space-y-1.5 relative z-10">
                                <Button className={`w-full h-9.5 ${SIGNAL_ORANGE} ${PREMIUM_ROUNDING_MD} font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 group/save overflow-hidden relative shadow-lg transition-all hover:scale-[1.01] active:scale-[0.99]`}
                                    onClick={handleSave} disabled={isSaving}>
                                    {isSaving ? (
                                        <RotateCcw className="animate-spin" size={15} />
                                    ) : (
                                        <>
                                            <CheckCircle2 size={15} className="group-hover:scale-110 transition-transform" />
                                            Commit Registry
                                        </>
                                    )}
                                </Button>

                                <Button variant="outline" className={`w-full h-7.5 ${PREMIUM_ROUNDING_MD} font-black uppercase tracking-widest text-[9px] text-zinc-500 border-zinc-200 dark:border-zinc-800 transition-all hover:bg-zinc-100 dark:hover:bg-zinc-800`}
                                    onClick={() => router.get("/purchase-return")}>
                                    Decline Logic
                                </Button>
                            </div>
                        </Card>
                    </div>
                </main>

                {/* Mobile Sticky Command Bar */}
                <AnimatePresence>
                    {showStickyFooter && (
                        <motion.div initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }} className="md:hidden fixed bottom-0 left-0 right-0 p-4 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-xl border-t border-zinc-200 dark:border-zinc-800 z-50 shadow-[0_-10px_40px_rgba(0,0,0,0.1)]">
                            <div className="flex items-center justify-between gap-4 max-w-lg mx-auto">
                                <div className="space-y-0.5">
                                    <div className="text-[8px] uppercase font-black text-zinc-400 tracking-widest">Net Settlement</div>
                                    <div className="text-xl font-black text-zinc-900 dark:text-white font-mono tracking-tighter">
                                        Rs {totals.net.toLocaleString()}
                                    </div>
                                </div>
                                <Button className={`h-12 px-8 ${SIGNAL_ORANGE} ${PREMIUM_ROUNDING_MD} font-black uppercase tracking-[0.2em] text-xs shadow-xl active:scale-95 transition-all`}
                                    onClick={handleSave} disabled={isSaving}>
                                    {isSaving ? <RotateCcw size={16} className="animate-spin" /> : "Commit"}
                                </Button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* ── SOURCE DOCUMENT SELECTION ── */}
                <Dialog open={invoiceDialogOpen} onOpenChange={setInvoiceDialogOpen}>
                    <DialogContent className={`max-w-[95vw] md:max-w-4xl w-full md:w-[900px] border-none bg-transparent shadow-none p-0`}>
                        <DialogTitle className="hidden">Source Document Registry</DialogTitle>
                        <DialogDescription className="hidden">Search and select previous purchase invoices to populate the return manifest.</DialogDescription>
                        <Card className={`${PREMIUM_GRADIENT} border border-zinc-200 dark:border-zinc-800 shadow-[0_0_80px_rgba(0,0,0,0.15)] dark:shadow-[0_0_80px_rgba(0,0,0,0.5)] p-0 overflow-hidden ${PREMIUM_ROUNDING}`}>
                            <div className="absolute inset-0 opacity-[0.03] dark:opacity-5 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]" />
                            <div className="p-4 md:p-6 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 flex flex-col md:flex-row md:justify-between md:items-center relative z-10 gap-4">
                                <div className="space-y-1">
                                    <div className="text-[10px] font-black text-orange-600 dark:text-orange-500 uppercase tracking-[0.4em]">Registry Search</div>
                                    <h2 className="text-sm md:text-xl font-black text-zinc-900 dark:text-white tracking-tighter uppercase leading-tight">DOCUMENT SOURCE: <br className="md:hidden" /> {selectedAccount?.title}</h2>
                                </div>
                                <div className="relative w-full md:w-96 mr-8">
                                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
                                    <Input autoFocus placeholder="SEARCH BY ID, DATE, OR VALUE..." value={invoiceSearch} onChange={e => setInvoiceSearch(e.target.value)}
                                        className={`h-10 bg-white dark:bg-white/5 border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-white font-mono text-[10px] tracking-widest pl-10 focus-visible:ring-orange-500 ${PREMIUM_ROUNDING_MD}`} />
                                </div>
                            </div>

                            <div className="max-h-[500px] overflow-auto p-4 custom-scrollbar relative z-10">
                                {loadingInvoices ? (
                                    <div className="flex flex-col items-center justify-center py-20 gap-4">
                                        <div className={`w-8 h-8 border-4 border-orange-500 border-t-transparent animate-spin ${PREMIUM_ROUNDING}`} />
                                        <div className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest animate-pulse">Scanning Registry...</div>
                                    </div>
                                ) : filteredInvoices.map((inv, idx) => {
                                    const isFullyReturned = inv.status === 'Returned' || !!inv.is_fully_returned || inv.returnable_pcs === 0;
                                    const isPartialReturn = !isFullyReturned && (inv.status === 'Partial Return' || (inv.returnable_pcs !== undefined && inv.returnable_pcs > 0));
                                    return (
                                    <motion.button key={inv.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.03 }}
                                        disabled={isFullyReturned}
                                        className={`w-full text-left p-4 mb-3 flex flex-col md:flex-row md:items-center justify-between group border transition-all active:scale-[0.99] ${PREMIUM_ROUNDING_MD} gap-4 md:gap-0 ${
                                            isFullyReturned
                                                ? 'bg-zinc-100/70 dark:bg-zinc-900/50 border-zinc-200 dark:border-zinc-800 opacity-50 cursor-not-allowed pointer-events-none'
                                                : 'bg-zinc-50 dark:bg-white/5 border-zinc-100 dark:border-zinc-800 hover:border-orange-500 cursor-pointer'
                                        }`}
                                        onClick={() => !isFullyReturned && handleSelectInvoice(inv)}>
                                        <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-8">
                                            <div className="flex justify-between md:block items-center">
                                                <div className="space-y-1">
                                                    <div className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest leading-none">ID#</div>
                                                    <div className={`text-lg font-black group-hover:text-orange-500 transition-colors tracking-tighter ${
                                                        isFullyReturned ? 'text-zinc-400 line-through' : 'text-zinc-900 dark:text-white'
                                                    }`}>{inv.invoice}</div>
                                                </div>
                                                <div className="md:hidden">
                                                    {isFullyReturned
                                                        ? <SignalBadge text="Returned" type="red" />
                                                        : isPartialReturn
                                                            ? <SignalBadge text="Partial Return" type="orange" />
                                                            : <SignalBadge text={inv.status} type={inv.status === 'Completed' ? 'green' : 'blue'} />}
                                                </div>
                                            </div>
                                            <div className="w-full md:w-px h-px md:h-8 bg-zinc-200 dark:bg-zinc-800" />
                                            <div className="flex justify-between md:block items-center">
                                                <div className="space-y-1">
                                                    <div className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest leading-none">Registry Date</div>
                                                    <div className="text-xs font-mono font-bold text-zinc-600 dark:text-zinc-300">{fmtDate(inv.date)}</div>
                                                </div>
                                                <div className="hidden md:block">
                                                    {isFullyReturned
                                                        ? <SignalBadge text="Returned" type="red" />
                                                        : isPartialReturn
                                                            ? <SignalBadge text="Partial Return" type="orange" />
                                                            : <SignalBadge text={inv.status} type={inv.status === 'Completed' ? 'green' : 'blue'} />}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between md:justify-end gap-0 md:gap-8 md:pr-4 bg-orange-500/5 md:bg-transparent -mx-4 -mb-4 md:mx-0 md:mb-0 p-4 md:p-0 border-t md:border-t-0 border-orange-500/10 md:border-transparent">
                                            <div className="space-y-1 text-left md:text-right">
                                                <div className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest leading-none">Net Value</div>
                                                <div className="text-sm md:text-base font-black text-zinc-900 dark:text-white leading-none">Rs {toNum(inv.net_total).toLocaleString()}</div>
                                            </div>
                                            <div className="space-y-1 text-right min-w-[100px] md:min-w-[120px]">
                                                <div className="text-[10px] font-black text-orange-600 dark:text-orange-500 uppercase tracking-widest leading-none">Outstanding</div>
                                                <div className="text-lg md:text-xl font-black text-orange-600 dark:text-orange-400 leading-none tracking-tighter">Rs {toNum(inv.remaining_amount).toLocaleString()}</div>
                                            </div>
                                            <ChevronRight size={18} className="text-zinc-300 dark:text-zinc-700 group-hover:text-orange-500 transition-colors hidden md:block" />
                                        </div>
                                    </motion.button>
                                    );
                                })}
                            </div>
                        </Card>
                    </DialogContent>
                </Dialog>

                {/* ── BULK ASSIGN ITEM DIALOG ── */}
                <Dialog open={assignItemDialogOpen} onOpenChange={setAssignItemDialogOpen}>
                    <DialogContent className={`max-w-[95vw] md:max-w-4xl w-full md:w-[900px] border-none bg-transparent shadow-none p-0`}>
                        <DialogTitle className="hidden">Bulk Item Assignment</DialogTitle>
                        <DialogDescription className="hidden">Select multiple items to add to the return manifest from the supplier's purchase history.</DialogDescription>
                        <Card className={`${PREMIUM_GRADIENT} border border-zinc-200 dark:border-zinc-800 shadow-2xl p-0 overflow-hidden ${PREMIUM_ROUNDING}`}>
                            <div className="p-4 md:p-6 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 flex flex-col md:flex-row md:justify-between md:items-center relative z-10 gap-4">
                                <div className="space-y-1">
                                    <div className="text-[10px] font-black text-orange-600 dark:text-orange-500 uppercase tracking-[0.4em]">Inventory Catalog</div>
                                    <h2 className="text-sm md:text-xl font-black text-zinc-900 dark:text-white tracking-tighter uppercase whitespace-nowrap">SUPPLIER: {selectedAccount?.title}</h2>
                                </div>
                                <div className="relative w-full md:w-96 mr-8">
                                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
                                    <Input placeholder="SEARCH CATALOG..." value={assignSearch} onChange={e => setAssignSearch(e.target.value)}
                                        className={`h-10 bg-white dark:bg-white/5 border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-white font-mono text-[10px] tracking-widest pl-10 focus-visible:ring-orange-500 ${PREMIUM_ROUNDING_MD}`} />
                                </div>
                            </div>

                            {/* Active invoice lock indicator */}
                            {activeAssignPurchaseId && (
                                <div className="px-4 py-2 bg-orange-500/10 border-b border-orange-500/20 flex items-center gap-2">
                                    <span className="text-[9px] font-black text-orange-600 uppercase tracking-widest">🔒 Locked to Invoice:</span>
                                    <span className="text-[10px] font-mono font-black text-orange-600">{activeAssignInvoiceNo}</span>
                                    <span className="text-[9px] text-orange-500/70 ml-1">— Items from other invoices are disabled</span>
                                </div>
                            )}
                            <div className="max-h-[450px] overflow-auto p-4 custom-scrollbar relative z-10 grid grid-cols-1 md:grid-cols-2 gap-3">
                                {filteredSupplierItems.map((pi, idx) => {
                                    const isLocked = activeAssignPurchaseId !== null && pi.purchase_id !== activeAssignPurchaseId;
                                    const returnablePcs = pi.returnable_pcs !== undefined ? toNum(pi.returnable_pcs) : null;
                                    const isFullyReturned = returnablePcs !== null && returnablePcs <= 0;
                                    const isDisabled = isLocked || isFullyReturned;
                                    const isSelected = selectedAssignIds.includes(pi.id);
                                    return (
                                    <motion.div key={pi.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.02 }}
                                        title={
                                            isFullyReturned ? 'This item has been fully returned already.' :
                                            isLocked ? `Only items from invoice ${activeAssignInvoiceNo} can be selected together.` : undefined
                                        }
                                        className={`flex items-center gap-4 p-3 border ${
                                            isSelected ? 'border-orange-500 bg-orange-500/5' :
                                            isDisabled ? 'border-zinc-100 dark:border-zinc-800/50 bg-zinc-100/50 dark:bg-zinc-900/30 opacity-40 cursor-not-allowed' :
                                            'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-white/5 cursor-pointer'
                                        } ${PREMIUM_ROUNDING_MD} transition-all group`}
                                        onClick={() => !isDisabled && toggleAssignSelection(pi)}>
                                        <Checkbox
                                            checked={isSelected}
                                            disabled={isDisabled}
                                            onCheckedChange={() => !isDisabled && toggleAssignSelection(pi)}
                                            className="border-zinc-300 dark:border-zinc-700 data-[state=checked]:bg-orange-500 disabled:opacity-30" />
                                        <div className="flex-1 min-w-0">
                                            <div className="flex justify-between items-start mb-1">
                                                <div className="text-[11px] font-black text-zinc-900 dark:text-white uppercase truncate tracking-tighter">{pi.item?.title}</div>
                                                <div className="flex items-center gap-1.5">
                                                    {isFullyReturned && (
                                                        <span className="text-[8px] font-black uppercase bg-rose-500/10 text-rose-600 border border-rose-500/20 px-1.5 py-0.5 rounded">Full Return</span>
                                                    )}
                                                    {!isFullyReturned && returnablePcs !== null && pi.already_returned_pcs > 0 && (
                                                        <span className="text-[8px] font-black uppercase bg-orange-500/10 text-orange-600 border border-orange-500/20 px-1.5 py-0.5 rounded">{returnablePcs} Left</span>
                                                    )}
                                                    <div className="text-[9px] font-mono font-black text-orange-500 bg-orange-500/10 px-1.5 py-0.5 rounded">{pi.invoice_no}</div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-3 text-[11px] font-mono font-bold text-zinc-600">
                                                <span>Rate: Rs {toNum(pi.last_trade_price ?? pi.item?.trade_price).toLocaleString()}</span>
                                                <span className="w-px h-2 bg-zinc-200 dark:bg-zinc-800" />
                                                <span>Inv: {toNum(pi.qty_carton)}F {toNum(pi.qty_pcs)}P</span>
                                                <span className="w-px h-2 bg-zinc-200 dark:bg-zinc-800" />
                                                <span className="text-emerald-600 font-bold">Live: {toNum(pi.item?.available_stock ?? pi.item?.total_stock_pcs ?? 0)} Pcs</span>
                                            </div>
                                            <div className="text-[10px] font-mono text-zinc-600/100 mt-1 uppercase">Purchased: <span className="text-zinc-600 dark:text-zinc-300 font-bold">{fmtDate(pi.date)}</span></div>
                                        </div>
                                    </motion.div>
                                    );
                                })}
                            </div>

                            <div className="p-4 bg-zinc-50 dark:bg-zinc-900/50 border-t border-zinc-100 dark:border-zinc-800 flex justify-between items-center relative z-10">
                                <div className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">
                                    {selectedAssignIds.length} Items Selected for Manifest
                                </div>
                                <div className="flex gap-3">
                                    <Button variant="ghost" className="h-9 text-[10px] font-black uppercase text-zinc-500" onClick={() => { setAssignItemDialogOpen(false); setSelectedAssignIds([]); setActiveAssignPurchaseId(null); setActiveAssignInvoiceNo(""); setActiveAssignInvoiceDate(""); }}>
                                        Cancel
                                    </Button>
                                    <Button className={`${ACCENT_GRADIENT} h-9 px-6 text-[10px] font-black uppercase text-white shadow-lg shadow-orange-500/20 active:scale-95 transition-all`}
                                        onClick={handleBulkAddItems} disabled={selectedAssignIds.length === 0}>
                                        <CheckCircle2 size={12} className="mr-2" />
                                        Add Selected to Manifest
                                    </Button>
                                </div>
                            </div>
                        </Card>
                    </DialogContent>
                </Dialog>

                {/* Inventory Context Dialog */}
                <Dialog open={inventoryContextOpen} onOpenChange={setInventoryContextOpen}>
                    <DialogContent className="max-w-sm p-0 overflow-hidden border-zinc-200 dark:border-zinc-800">
                        <DialogTitle className="sr-only">Inventory Context</DialogTitle>
                        <DialogDescription className="sr-only">Stock, pricing and purchase details for the selected item</DialogDescription>
                        {(() => {
                            const row = focusedRowId ? rowsWithAmount.find(r => r.id === focusedRowId) : null;
                            if (!row || !row.item_id) {
                                return (
                                    <div className="p-8 text-center text-[11px] font-black text-zinc-400 uppercase tracking-widest">
                                        No item selected.
                                    </div>
                                );
                            }
                            return (
                                <div className="relative overflow-hidden">
                                    {/* Header */}
                                    <div className="flex items-center gap-3 px-5 py-4 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900">
                                        <div className="w-8 h-8 rounded-lg bg-orange-500/10 flex items-center justify-center">
                                            <Package size={16} className="text-orange-500" />
                                        </div>
                                        <div>
                                            <div className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Inventory Context</div>
                                            <div className="text-xs font-black text-zinc-800 dark:text-zinc-100 uppercase tracking-tight">
                                                {row.item_title}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Body */}
                                    <div className="p-5 space-y-3.5 text-xs">
                                        {/* SKU */}
                                        <div className="flex items-center justify-between">
                                            <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">SKU Registry</span>
                                            <span className="font-mono font-bold text-zinc-700 dark:text-zinc-300">
                                                {row.item_id.toString().padStart(6, '0')}
                                            </span>
                                        </div>

                                        {/* Unit Config */}
                                        <div className="flex items-center justify-between">
                                            <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Unit Config</span>
                                            <span className="font-bold text-zinc-800 dark:text-zinc-200">
                                                1 × {toNum(row.packing)} PCS
                                            </span>
                                        </div>

                                        {/* Live Stock */}
                                        <div className="flex items-center justify-between">
                                            <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Live Stock</span>
                                            <span className="font-bold text-emerald-600">
                                                {toNum(row.current_stock).toLocaleString()} <span className="text-[10px] opacity-60">PCS</span>
                                            </span>
                                        </div>

                                        <div className="h-px bg-zinc-100 dark:bg-zinc-800" />

                                        {/* Purchase Invoice */}
                                        <div className="flex items-center justify-between">
                                            <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Purchase Invoice</span>
                                            <span className="font-mono font-bold text-zinc-700 dark:text-zinc-300">
                                                {row.purchase_invoice || "N/A"}
                                            </span>
                                        </div>

                                        {/* Purchase Date */}
                                        <div className="flex items-center justify-between">
                                            <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Purchase Date</span>
                                            <span className="font-bold text-zinc-700 dark:text-zinc-300">
                                                {row.purchase_date ? fmtDate(row.purchase_date) : "N/A"}
                                            </span>
                                        </div>

                                        {/* Purchased Quantity */}
                                        <div className="flex items-center justify-between">
                                            <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Purchased Qty</span>
                                            <span className="font-bold text-zinc-700 dark:text-zinc-300">
                                                {row.sold_full}F &bull; {row.sold_pcs}P
                                            </span>
                                        </div>

                                        {/* Purchase Price */}
                                        <div className="bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-100 dark:border-zinc-800 rounded-lg p-3 flex justify-between items-center">
                                            <span className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Purchase Price</span>
                                            <span className="font-black text-zinc-800 dark:text-zinc-100 font-mono">
                                                Rs {toNum(row.rate).toFixed(2)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })()}
                    </DialogContent>
                </Dialog>

                <style>{`
                    .custom-scrollbar::-webkit-scrollbar { width: 4px; }
                    .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                    .custom-scrollbar::-webkit-scrollbar-thumb { background: #3f3f46; border-radius: 10px; }
                    .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #f97316; }

                    @keyframes live-pulse {
                        0% { transform: scale(1); opacity: 1; }
                        50% { transform: scale(1.2); opacity: 0.5; }
                        100% { transform: scale(1); opacity: 1; }
                    }
                    .animate-live-pulse {
                        animation: live-pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
                    }
                `}</style>
                {/* Smart Supplier Selection Dialog (F1) */}
                <SmartAccountDialog
                    open={desktopAccOpen}
                    onOpenChange={setDesktopAccOpen}
                    context="purchase_return"
                    selectedAccountId={selectedAccount?.id ?? null}
                    onSelect={(acc) => handleAccountSelect(acc)}
                    onAfterSelect={() => scheduleVisibleFocus([sourceInvoiceBtnRef, desktopFirstAssignBtnRef], { delayMs: 80, retries: 5 })}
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
                        type="create"
                        onReturn={() => {
                            setShowSuccessDialog(false);
                            router.get("/purchase-return/create");
                        }}
                    />
                )}
            </SidebarInset>
        </SidebarProvider>
    );
}
