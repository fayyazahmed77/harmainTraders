// sales_return/create.tsx
import React, { useState, useMemo, useEffect, useRef } from "react";
import { router, usePage } from "@inertiajs/react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { SuccessDialog } from "./components/SuccessDialog";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { BreadcrumbItem } from "@/types";
import {
    Trash2, Plus, CalendarIcon, RotateCcw, FileText,
    Search, ChevronRight, Hash, User as UserIcon,
    ArrowRightLeft, BadgePercent, Calculator, Package, Info, CheckCircle2,
    ArrowDownToLine, Clock, Banknote, Database, ShieldCheck, History, Tags, Building2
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
    { title: "Sales Return", href: "/sales-return" },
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
const CARD_BASE = "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-md shadow-zinc-200/50 dark:shadow-none";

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
    taxPercent: number;
    discPercent: number;
    taxReadOnly?: boolean;
    discReadOnly?: boolean;
    orig_subtotal?: number;
    orig_discount?: number;
    orig_tax?: number;
    amount: number;
    packing: number;
    // Bonus Fields
    bonus_full: number;
    bonus_pcs: number;
    has_bonus_available?: boolean;
    already_returned_pcs?: number;
    returnable_pcs?: number;
    // Intelligence Fields
    sales_date?: string;
    sales_invoice?: string;
    current_stock?: number;
    tp?: number;
    salesman?: string;
}

interface Account {
    id: number;
    title: string;
    aging_days?: number;
    credit_limit?: number | string;
    saleman_id?: number;
}

interface Invoice {
    id: number;
    invoice: string;
    date: string;
    net_total: number;
    returnable_amount?: number;
    remaining_amount: number;
    status: string;
    is_fully_returned?: boolean;
    returnable_pcs?: number;
}

interface Props {
    accounts: Account[];
    salemans: { id: number; name: string }[];
    nextInvoiceNo: string;
    paymentAccounts: { id: number; title: string; code: string }[];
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
    const updatedStock = currentStockPcs + totalReturnPcs; // For Sales Return, stock increases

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
                                INV: {row.sales_invoice}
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
                                {fmtDate(row.sales_date || "")}
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <div className="flex items-center gap-2 text-zinc-400">
                                <UserIcon size={10} />
                                <div className="text-[9px] font-black uppercase tracking-widest">Assignee</div>
                            </div>
                            <div className="text-xs font-black text-zinc-700 dark:text-zinc-300 truncate tracking-tight uppercase">
                                {row.salesman}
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
                                <div className="text-[9px] font-black uppercase tracking-widest">Sales Qty</div>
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
                                    <div className="text-[8px] font-black uppercase tracking-widest text-zinc-400">Sold Price</div>
                                </div>
                                <div className="text-sm font-black text-zinc-900 dark:text-white font-mono tracking-tighter">Rs {row.rate}</div>
                            </div>
                            <div className="space-y-1">
                                <div className="flex items-center gap-1.5 text-zinc-400 opacity-60">
                                    <Tags size={10} />
                                    <div className="text-[8px] font-black uppercase tracking-widest ">Item T.P</div>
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
                                        className="text-[10px] font-black text-emerald-600 flex items-center gap-0.5">
                                        <Plus size={9} className="stroke-[3]" /> {totalReturnPcs} PCS
                                    </motion.div>
                                )}
                                <div className="flex items-baseline gap-1 mt-0.5">
                                    <span className="text-[8px] font-bold text-zinc-400 uppercase mr-1">Projected:</span>
                                    <span className="text-lg font-black text-emerald-600 tracking-tighter leading-none">{updatedStock}</span>
                                    <span className="text-[9px] font-black text-emerald-600/50 uppercase">Pcs</span>
                                </div>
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

// ───────────────────────────────────────────
// Main Component
// ───────────────────────────────────────────
export default function SalesReturnCreatePage({ accounts, salemans, nextInvoiceNo, paymentAccounts, firms }: Props) {
    const scrollContainerRef = React.useRef<HTMLDivElement>(null);
    const { errors } = usePage().props as any;
    const [showSuccessDialog, setShowSuccessDialog] = useState(false);
    const [successData, setSuccessData] = useState<any>(null);

    useEffect(() => {
        if (errors && Object.keys(errors).length > 0) {
            Object.keys(errors).forEach((key) => {
                toast.error(`${key}: ${errors[key]}`);
            });
        }
    }, [errors]);

    // ── Header state ──────────────────────────
    const [date, setDate] = useState<Date>(new Date());
    const [calOpen, setCalOpen] = useState(false);
    const [invoiceNo, setInvoiceNo] = useState(nextInvoiceNo);
    const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
    const [previousBalance, setPreviousBalance] = useState<number>(0);
    const [outstandingBalance, setOutstandingBalance] = useState<number | null>(null);
    const [creditBalance, setCreditBalance] = useState<number | null>(null);
    const [advanceBalance, setAdvanceBalance] = useState<number | null>(null);
    const [extraDiscount, setExtraDiscount] = useState<number>(0);
    const [accountSearch, setAccountSearch] = useState("");
    const [refundAmount, setRefundAmount] = useState(0);
    const [selectedPaymentAccountId, setSelectedPaymentAccountId] = useState<string | null>(null);
    const [selectedInvoice, setSelectedInvoice] = useState<Invoice & { firm_id?: number } | null>(null);
    const [originalInvoiceNo, setOriginalInvoiceNo] = useState("");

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

    const [desktopAccOpen, setDesktopAccOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const isSubmittingRef = React.useRef(false);
    const [idempotencyKey, setIdempotencyKey] = useState<string>(() => typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : ('key_' + Date.now() + '_' + Math.random().toString(36).substring(2)));

    // ── Mobile specific states ────────────────
    const [showStickyFooter, setShowStickyFooter] = useState(true);
    const lastScrollY = React.useRef(0);
    const [mobileAccOpen, setMobileAccOpen] = useState(false);

    // Determines if we show cash refund or balance adjustment
    const isPaidInvoice = useMemo(() => {
        if (!selectedInvoice) return false;
        return toNum(selectedInvoice.remaining_amount) <= 0;
    }, [selectedInvoice]);

    // Reset refund if invoice type changes
    useEffect(() => {
        if (!isPaidInvoice) {
            setRefundAmount(0);
            setSelectedPaymentAccountId(null);
        }
    }, [isPaidInvoice]);

    // ── Method B: Assign Items Dialog state ───
    const [assignItemDialogOpen, setAssignItemDialogOpen] = useState(false);
    const [assignSearch, setAssignSearch] = useState("");
    const [selectedAssignIds, setSelectedAssignIds] = useState<number[]>([]);
    // Tracks which sale_id is locked when the user selects from catalog
    const [activeAssignSaleId, setActiveAssignSaleId] = useState<number | null>(null);
    const [activeAssignInvoiceNo, setActiveAssignInvoiceNo] = useState<string>("");
    const [activeAssignInvoiceDate, setActiveAssignInvoiceDate] = useState<string>("");

    const toggleAssignSelection = (ci: any) => {
        const id = ci.id;
        setSelectedAssignIds(prev => {
            if (prev.includes(id)) {
                // Deselecting – if no more items remain from this invoice, clear lock
                const remaining = prev.filter(x => x !== id);
                if (remaining.length === 0) {
                    setActiveAssignSaleId(null);
                    setActiveAssignInvoiceNo("");
                    setActiveAssignInvoiceDate("");
                }
                return remaining;
            } else {
                // Selecting – lock to this item's sale_id on first selection
                if (prev.length === 0) {
                    setActiveAssignSaleId(ci.sale_id ?? null);
                    setActiveAssignInvoiceNo(ci.invoice_no ?? "");
                    setActiveAssignInvoiceDate(ci.date ?? "");
                }
                return [...prev, id];
            }
        });
    };

    useEffect(() => {
        const container = scrollContainerRef.current;
        if (!container) return;

        const handleScroll = () => {
            const currentScrollY = container.scrollTop;
            const scrollHeight = container.scrollHeight;
            const clientHeight = container.clientHeight;

            // Show if near top or bottom
            if (currentScrollY < 10 || currentScrollY + clientHeight >= scrollHeight - 50) {
                setShowStickyFooter(true);
            }
            // Hide on scroll down, show on scroll up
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
        taxPercent: 0,
        discPercent: 0,
        taxReadOnly: false,
        discReadOnly: false,
        amount: 0,
        packing: 1,
        bonus_full: 0,
        bonus_pcs: 0,
        has_bonus_available: false,
        sales_date: "",
        sales_invoice: "",
        current_stock: 0,
        tp: 0,
        salesman: "",
    });

    const [rows, setRows] = useState<RowData[]>([getEmptyRow()]);

    const updateRowQty = (rowId: number, field: 'full' | 'pcs' | 'bonus_full' | 'bonus_pcs', val: number) => {
        const row = rows.find(r => r.id === rowId);
        if (!row) return;

        const packing = toNum(row.packing) || 1;
        const soldTotal = (toNum(row.sold_full) * packing) + toNum(row.sold_pcs);
        const returnablePcs = row.returnable_pcs !== undefined ? toNum(row.returnable_pcs) : soldTotal;
        
        let proposedFull = field === 'full' ? val : toNum(row.full);
        let proposedPcs = field === 'pcs' ? val : toNum(row.pcs);
        let proposedBonusFull = field === 'bonus_full' ? val : toNum(row.bonus_full);
        let proposedBonusPcs = field === 'bonus_pcs' ? val : toNum(row.bonus_pcs);
        
        const proposedMainPcs = (proposedFull * packing) + proposedPcs;
        const proposedBonusPcsTotal = (proposedBonusFull * packing) + proposedBonusPcs;
        const proposedTotal = proposedMainPcs + proposedBonusPcsTotal;
        
        if (proposedTotal > returnablePcs) {
            toast.warning(`Total quantity (incl. bonus) exceeds returnable limit of ${returnablePcs} Pcs for ${row.item_title}`);
            const otherFieldsPcs = returnablePcs - (
                (field === 'full' || field === 'pcs') ? proposedBonusPcsTotal : proposedMainPcs
            );
            const allowedPcs = Math.max(0, otherFieldsPcs);
            
            if (field === 'full') {
                proposedFull = Math.floor(allowedPcs / packing);
                proposedPcs = Math.min(proposedPcs, allowedPcs - (proposedFull * packing));
            } else if (field === 'pcs') {
                proposedPcs = Math.max(0, allowedPcs - (proposedFull * packing));
            } else if (field === 'bonus_full') {
                proposedBonusFull = Math.floor(allowedPcs / packing);
                proposedBonusPcs = Math.min(proposedBonusPcs, allowedPcs - (proposedBonusFull * packing));
            } else if (field === 'bonus_pcs') {
                proposedBonusPcs = Math.max(0, allowedPcs - (proposedBonusFull * packing));
            }
        }

        setRows(prev => prev.map(r => r.id === rowId ? {
            ...r,
            full: proposedFull,
            pcs: proposedPcs,
            bonus_full: proposedBonusFull,
            bonus_pcs: proposedBonusPcs
        } : r));
    };

    const [selectedRowItemId, setSelectedRowItemId] = useState<number | null>(null);
    const [inventoryContextOpen, setInventoryContextOpen] = useState(false);
    const [rowSearchMap, setRowSearchMap] = useState<Record<number, string>>({});
    const [rowPopoverOpen, setRowPopoverOpen] = useState<Record<number, boolean>>({});
    const [customerItems, setCustomerItems] = useState<any[]>([]);
    const [focusedRowId, setFocusedRowId] = useState<number | null>(null);
    const manifestRef = useRef<HTMLDivElement>(null);

    // Clear focus on outside click
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (manifestRef.current && !manifestRef.current.contains(event.target as Node)) {
                setFocusedRowId(null);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // ── Account selection ──────────────────────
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
        setPreviousBalance(0);
        setOutstandingBalance(null);
        setCreditBalance(null);
        setAdvanceBalance(null);
        setExtraDiscount(0);

        if (acc) {
            fetch(`/sales-return/customer/${acc.id}/purchased-items`)
                .then(r => r.json())
                .then(data => { if (Array.isArray(data)) setCustomerItems(data); })
                .catch(console.error);

            fetch(`/account/${acc.id}/detailed-balances`)
                .then(r => r.json())
                .then(data => {
                    setPreviousBalance(toNum(data.previous_balance));
                    setOutstandingBalance(toNum(data.outstanding));
                    setCreditBalance(toNum(data.credit_balance));
                    setAdvanceBalance(toNum(data.advance_balance));
                })
                .catch(console.error);
        }
        setMobileAccOpen(false);
        setDesktopAccOpen(false);
    };

    // ── Invoice logic ──────────────────────────
    const openInvoiceDialog = () => {
        if (!selectedAccount) return;
        setInvoiceDialogOpen(true);
        if (invoices.length === 0) {
            setLoadingInvoices(true);
            fetch(`/sales-return/customer/${selectedAccount.id}/invoices`)
                .then(r => r.json())
                .then(data => { if (Array.isArray(data)) setInvoices(data); })
                .catch(console.error)
                .finally(() => setLoadingInvoices(false));
        }
    };

    const handleSelectInvoice = (inv: Invoice) => {
        setInvoiceDialogOpen(false);
        setSelectedInvoice(inv);
        setOriginalInvoiceNo(inv.invoice);
        fetch(`/sales-return/invoice/${inv.id}/items`)
            .then(r => r.json())
            .then(data => {
                if (data.items && Array.isArray(data.items)) {
                    const loadedRows = data.items.map((si: any) => {
                        const s_full = toNum(si.qty_carton);
                        const s_pcs = toNum(si.qty_pcs);
                        const rate = toNum(si.trade_price);
                        const packing = Math.max(1, toNum(si.item?.packing_qty || si.item?.packing_full || 1));
                        const calcBase = Math.round((s_full * rate) + (s_pcs * (rate / packing)));
                        const origSubtotal = toNum(si.subtotal) > 0 ? toNum(si.subtotal) : calcBase;
                        const base = origSubtotal;

                        const taxAmt = toNum(si.gst_amount || 0);
                        const discAmt = toNum(si.discount || 0);

                        // Derived percentages - strictly from per-carton base / original subtotal
                        const taxableBase = base - discAmt;
                        const taxVal = (taxAmt > 0 && taxableBase > 0) ? +((taxAmt / taxableBase) * 100).toFixed(4) : 0;
                        const discVal = (discAmt > 0 && base > 0) ? +((discAmt / base) * 100).toFixed(4) : 0;

                        const alreadyReturned = toNum(si.already_returned_pcs);
                        const returnablePcs = toNum(si.returnable_pcs ?? si.total_pcs);
                        const soldNonBonusPcs = (s_full * packing) + s_pcs;
                        const remNonBonusPcs = alreadyReturned > 0
                            ? Math.max(0, soldNonBonusPcs - alreadyReturned)
                            : soldNonBonusPcs;
                        const initFull = alreadyReturned === 0
                            ? s_full
                            : (s_full === 0 ? 0 : Math.floor(remNonBonusPcs / packing));
                        const initPcs = alreadyReturned === 0
                            ? s_pcs
                            : (s_full === 0 ? remNonBonusPcs : (remNonBonusPcs % packing));

                        return {
                            id: Math.random(),
                            item_id: si.item_id,
                            item_title: si.item?.title ?? "",
                            full: initFull,
                            pcs: initPcs,
                            sold_full: s_full,
                            sold_pcs: s_pcs,
                            rate: rate,
                            taxPercent: taxVal,
                            discPercent: discVal,
                            taxReadOnly: true,
                            discReadOnly: true,
                            orig_subtotal: origSubtotal,
                            orig_discount: discAmt,
                            orig_tax: taxAmt,
                            amount: 0,
                            packing: packing,
                            bonus_full: 0,
                            bonus_pcs: 0,
                            has_bonus_available: toNum(si.bonus_carton) > 0 || toNum(si.bonus_pcs) > 0,
                            already_returned_pcs: alreadyReturned,
                            returnable_pcs: returnablePcs,
                            sales_date: inv.date,
                            sales_invoice: inv.invoice,
                            current_stock: toNum(si.item?.available_stock ?? si.item?.total_stock_pcs ?? (toNum(si.item?.stock_1) * packing + toNum(si.item?.stock_2))),
                            tp: toNum(si.item?.trade_price),
                            salesman: salemans.find(s => s.id === (selectedAccount?.saleman_id || si.salesman_id))?.name || "N/A",
                        };
                    });
                    setRows(loadedRows.length > 0 ? loadedRows : [getEmptyRow()]);
                    if (loadedRows.length > 0) {
                        setFocusedRowId(loadedRows[0].id);
                        setTimeout(() => focusRowAtIndex(0, "full"), 100);
                    }
                    if (data.returnable_amount !== undefined) {
                        setSelectedInvoice(prev => prev ? { ...prev, returnable_amount: data.returnable_amount } : prev);
                    }
                    setInvoiceDialogOpen(false);
                }
            });
    };

    // ── Manual Item selection ──────────────────
    const handleManualItemSelect = (rowId: number, itemId: number) => {
        const found = customerItems.find((ci: any) => ci.item_id === itemId);
        if (!found) return;

        const it = found.item;
        const s_full = toNum(found.qty_carton);
        const s_pcs = toNum(found.qty_pcs);
        const rate = toNum(found.last_trade_price ?? 0);
        const packing = Math.max(1, toNum(it?.packing_qty || it?.packing_full || 1));
        const calcBase = Math.round((s_full * rate) + (s_pcs * (rate / packing)));
        const origSubtotal = toNum(found.subtotal) > 0 ? toNum(found.subtotal) : calcBase;
        const base = origSubtotal;

        const taxAmt = toNum(found.gst_amount || 0);
        const discAmt = toNum(found.discount || 0);

        const taxableBase = base - discAmt;
        const taxVal = (taxAmt > 0 && taxableBase > 0) ? +((taxAmt / taxableBase) * 100).toFixed(4) : 0;
        const discVal = (discAmt > 0 && base > 0) ? +((discAmt / base) * 100).toFixed(4) : 0;

        setRows(prev => prev.map(r => r.id === rowId ? {
            ...r,
            item_id: itemId,
            item_title: it?.title ?? "",
            full: 0,
            pcs: 0,
            sold_full: s_full,
            sold_pcs: s_pcs,
            rate: rate,
            taxPercent: taxVal,
            discPercent: discVal,
            taxReadOnly: true,
            discReadOnly: true,
            orig_subtotal: origSubtotal,
            orig_discount: discAmt,
            orig_tax: taxAmt,
            packing: packing,
            sales_date: found.date,
            sales_invoice: found.invoice_no,
            current_stock: toNum(it?.available_stock ?? it?.total_stock_pcs ?? (toNum(it?.stock_1) * packing + toNum(it?.stock_2))),
            tp: toNum(it?.trade_price),
            bonus_full: 0,
            bonus_pcs: 0,
            has_bonus_available: toNum(found.bonus_carton) > 0 || toNum(found.bonus_pcs) > 0,
            already_returned_pcs: toNum(found.already_returned_pcs),
            returnable_pcs: toNum(found.returnable_pcs ?? found.total_pcs),
            salesman: salemans.find(s => s.id === (selectedAccount?.saleman_id || found.salesman_id))?.name || "N/A",
        } : r));
        setFocusedRowId(rowId);
        setSelectedRowItemId(itemId);
    };

    const handleBulkAddItems = () => {
        const itemsToAdd = customerItems.filter(ci => selectedAssignIds.includes(ci.id));
        const newRows = itemsToAdd.map(ci => {
            const s_full = toNum(ci.qty_carton);
            const s_pcs = toNum(ci.qty_pcs);
            const rate = toNum(ci.last_trade_price ?? 0);
            const it = ci.item;
            const packing = Math.max(1, toNum(it?.packing_qty || it?.packing_full || 1));
            const calcBase = Math.round((s_full * rate) + (s_pcs * (rate / packing)));
            const origSubtotal = toNum(ci.subtotal) > 0 ? toNum(ci.subtotal) : calcBase;
            const base = origSubtotal;

            const taxAmt = toNum(ci.gst_amount || 0);
            const discAmt = toNum(ci.discount || 0);

            const taxableBase = base - discAmt;
            const taxVal = (taxAmt > 0 && taxableBase > 0) ? +((taxAmt / taxableBase) * 100).toFixed(4) : 0;
            const discVal = (discAmt > 0 && base > 0) ? +((discAmt / base) * 100).toFixed(4) : 0;

            return {
                id: Math.random(),
                item_id: ci.item_id,
                item_title: it?.title ?? "",
                full: 0,
                pcs: 0,
                sold_full: s_full,
                sold_pcs: s_pcs,
                rate: rate,
                taxPercent: taxVal,
                discPercent: discVal,
                taxReadOnly: true,
                discReadOnly: true,
                orig_subtotal: origSubtotal,
                orig_discount: discAmt,
                orig_tax: taxAmt,
                amount: 0,
                packing: packing,
                sales_date: ci.date,
                sales_invoice: ci.invoice_no,
                current_stock: toNum(it?.available_stock ?? it?.total_stock_pcs ?? (toNum(it?.stock_1) * packing + toNum(it?.stock_2))),
                tp: toNum(it?.trade_price),
                bonus_full: 0,
                bonus_pcs: 0,
                has_bonus_available: toNum(ci.bonus_carton) > 0 || toNum(ci.bonus_pcs) > 0,
                already_returned_pcs: toNum(ci.already_returned_pcs),
                returnable_pcs: toNum(ci.returnable_pcs ?? ci.total_pcs),
                salesman: salemans.find(s => s.id === (selectedAccount?.saleman_id || ci.salesman_id))?.name || "N/A",
            };
        });

        // Auto-assign the source invoice from the selected catalog items
        if (activeAssignInvoiceNo && !originalInvoiceNo) {
            setOriginalInvoiceNo(activeAssignInvoiceNo);
            // Build a minimal invoice object so the transaction bar renders correctly
            const matchedInvoice = invoices.find(inv => inv.invoice === activeAssignInvoiceNo);
            if (matchedInvoice) {
                setSelectedInvoice(matchedInvoice);
            } else {
                // Invoices list may not be loaded; create a stub so UI shows the invoice number
                setSelectedInvoice({
                    id: activeAssignSaleId ?? 0,
                    invoice: activeAssignInvoiceNo,
                    date: activeAssignInvoiceDate,
                    net_total: 0,
                    remaining_amount: 1, // non-zero → balance adjustment mode (safe default)
                    status: 'Pending',
                });
            }
        }

        setRows(p => {
            const cleanRows = p.filter(r => r.item_id);
            const combined = [...newRows, ...cleanRows];
            if (combined.length === 0) combined.push(getEmptyRow());
            if (newRows.length > 0) setFocusedRowId(newRows[0].id);
            return combined;
        });

        setAssignItemDialogOpen(false);
        setSelectedAssignIds([]);
        setActiveAssignSaleId(null);
        setActiveAssignInvoiceNo("");
        setActiveAssignInvoiceDate("");
        setAssignSearch("");
    };

    // ── Calculations ───────────────────────────
    const rowsWithAmount = useMemo(() => {
        return rows.map(r => {
            const packing = Math.max(1, toNum(r.packing) || 1);
            const units = toNum(r.full) * packing + toNum(r.pcs);
            const rate = toNum(r.rate);
            const isFullLineReturn = r.orig_subtotal !== undefined && r.orig_subtotal > 0
                && toNum(r.full) === toNum(r.sold_full)
                && toNum(r.pcs) === toNum(r.sold_pcs);

            // Match Sales row calculation: Sales rounds each row's gross subtotal via Math.round((full * rate) + (pcs * (rate / packing)))
            const rawBase = (toNum(r.full) * rate) + (toNum(r.pcs) * (rate / packing));
            const baseAmount = units === 0
                ? 0
                : (isFullLineReturn ? toNum(r.orig_subtotal) : Math.round(rawBase));

            const discPercent = toNum(r.discPercent);
            const taxPercent = toNum(r.taxPercent);

            const discAmount = (r.discReadOnly && r.orig_subtotal && r.orig_subtotal > 0 && r.orig_discount !== undefined)
                ? (isFullLineReturn ? toNum(r.orig_discount) : (toNum(r.orig_discount) * (baseAmount / r.orig_subtotal)))
                : ((discPercent / 100) * baseAmount);

            const taxableAmount = baseAmount - discAmount;

            const taxAmount = (r.taxReadOnly && r.orig_subtotal && r.orig_subtotal > 0 && r.orig_tax !== undefined)
                ? (isFullLineReturn ? toNum(r.orig_tax) : (toNum(r.orig_tax) * (baseAmount / r.orig_subtotal)))
                : ((taxPercent / 100) * taxableAmount);

            const finalAmount = taxableAmount + taxAmount;

            return { 
                ...r, 
                amount: +finalAmount.toFixed(2),
                computed_units: units,
                computed_base: baseAmount,
                computed_tax: taxAmount,
                computed_disc: discAmount
            };
        });
    }, [rows]);

    const hasAnyBonus = useMemo(() => rows.some(r => r.has_bonus_available), [rows]);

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
            mobileAccOpen ||
            showSuccessDialog ||
            inventoryContextOpen ||
            calOpen,
        onRowFocus: (row) => {
            setFocusedRowId(row.id);
            setSelectedRowItemId(row.item_id ?? null);
        },
    });

    // Auto-focus flow refs: Step 1 (Client Designation) -> Step 2 (Source Invoice -> First Row Full Qty)
    const desktopAccountTriggerRef = useRef<HTMLButtonElement>(null);
    const mobileAccountTriggerRef = useRef<HTMLButtonElement>(null);
    const sourceInvoiceBtnRef = useRef<HTMLButtonElement>(null);
    const desktopFirstAssignBtnRef = useRef<HTMLButtonElement>(null);

    useMountAutoFocus([desktopAccountTriggerRef, mobileAccountTriggerRef]);

    const totals = useMemo(() => {
        let gross = 0, tax = 0, disc = 0;
        rowsWithAmount.forEach(r => {
            gross += r.computed_base;
            disc += r.computed_disc;
            tax += r.computed_tax;
        });

        const grossVal = +gross.toFixed(2);
        const discVal = +disc.toFixed(2);
        const taxVal = +tax.toFixed(2);
        let netVal = Math.round(grossVal - discVal + taxVal);

        if (selectedInvoice) {
            const maxReturnable = Number(selectedInvoice.returnable_amount ?? selectedInvoice.net_total ?? 0);
            if (maxReturnable > 0 && netVal > maxReturnable && (netVal - maxReturnable) <= 50) {
                netVal = maxReturnable;
            }
        }

        return {
            gross: grossVal,
            disc: discVal,
            tax: taxVal,
            net: netVal,
        };
    }, [rowsWithAmount, selectedInvoice]);

    const filteredInvoices = useMemo(() => {
        const q = invoiceSearch.toLowerCase();
        return invoices.filter(inv => inv.invoice.toLowerCase().includes(q) || inv.date.includes(q));
    }, [invoices, invoiceSearch]);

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

        if (!selectedAccount) { alert("Please identify the customer first."); return; }
        if (!originalInvoiceNo) { alert("Please select a source invoice to attach this return."); return; }
        if (rowCount === 0) { alert("Please assign items to the manifest before executing return."); return; }
        if (validRows.length === 0) { alert("Please enter return quantities (Cartons or PCS) for the assigned items."); return; }

        isSubmittingRef.current = true;
        setIsSaving(true);

        const payload = {
            idempotency_key: idempotencyKey,
            date: date.toISOString().split('T')[0],
            invoice: invoiceNo,
            original_invoice: originalInvoiceNo,
            customer_id: selectedAccount.id,
            previous_balance: previousBalance,
            salesman_id: selectedAccount.saleman_id ?? null,
            firm_id: selectedFirmId && selectedFirmId !== "0" ? Number(selectedFirmId) : null,
            no_of_items: validRows.length,
            gross_total: totals.gross,
            discount_total: totals.disc,
            tax_total: totals.tax,
            net_total: totals.net,
            extra_discount: extraDiscount,
            paid_amount: refundAmount,
            payment_account_id: selectedPaymentAccountId,
            remaining_amount: totals.net - extraDiscount - refundAmount,
            sale_id: selectedInvoice ? selectedInvoice.id : null,
            items: validRows.map(r => {
                return {
                    item_id: r.item_id,
                    qty_carton: r.full,
                    qty_pcs: r.pcs,
                    bonus_qty_carton: r.bonus_full,
                    bonus_qty_pcs: r.bonus_pcs,
                    total_pcs: (toNum(r.full) + toNum(r.bonus_full || 0)) * r.packing + toNum(r.pcs) + toNum(r.bonus_pcs || 0),
                    trade_price: r.rate,
                    discount: +r.computed_disc.toFixed(2),
                    gst_amount: +r.computed_tax.toFixed(2),
                    subtotal: r.amount,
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
            setPreviousBalance(0);
            setOutstandingBalance(null);
            setCreditBalance(null);
            setAdvanceBalance(null);
            setSelectedPaymentAccountId("");
            setIdempotencyKey(typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : ('key_' + Date.now() + '_' + Math.random().toString(36).substring(2)));
        };

        router.post("/sales-return", payload, {
            onSuccess: (page) => {
                isSubmittingRef.current = false;
                setIsSaving(false);
                const flashError = (page.props as any)?.flash?.error;
                if (flashError) {
                    return;
                }
                const id = (page.props as any).id || (page.props as any).flash?.id;
                
                setSuccessData({
                    customerName: selectedAccount?.title || "Customer",
                    totalAmount: totals.net,
                    itemCount: validRows.length,
                    totalFull: validRows.reduce((acc, r) => acc + toNum(r.full), 0),
                    totalPcs: validRows.reduce((acc, r) => acc + toNum(r.pcs), 0),
                    totalDiscount: totals.disc,
                    saleId: id,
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
                                        <div className="text-xs font-black text-orange-600 font-mono tracking-tighter uppercase">{invoiceNo}</div>
                                    </div>
                                    <div className="text-right space-y-0.5">
                                        <div className="text-[9px] uppercase font-black text-zinc-400 dark:text-zinc-500 tracking-widest text-right">Return Date</div>
                                        <div className="text-xs font-black text-zinc-800 dark:text-zinc-100 flex items-center justify-end gap-1.5 leading-none">
                                            <CalendarIcon size={11} className="text-zinc-400" />
                                            {fmtDate(date.toISOString())}
                                        </div>
                                    </div>
                                </div>

                                <TechLabel label="Client Designation" icon={UserIcon}>
                                    <SmartAccountTrigger
                                        ref={mobileAccountTriggerRef}
                                        value={selectedAccount ? { id: selectedAccount.id, title: selectedAccount.title } : null}
                                        onClick={() => setDesktopAccOpen(true)}
                                        onClear={() => handleAccountSelect(null)}
                                        onKeyDown={(e) => handleTabJump(e, [sourceInvoiceBtnRef, desktopFirstAssignBtnRef])}
                                        placeholder="Identify Customer..."
                                        className={`w-full h-9 ${PREMIUM_ROUNDING_MD} font-black text-xs uppercase tracking-tighter bg-zinc-50 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 hover:border-orange-500 shadow-sm`}
                                    />
                                </TechLabel>

                                <TechLabel label="Return Authorization" icon={Hash}>
                                    <Input value={invoiceNo} onChange={e => setInvoiceNo(e.target.value)} className={`h-8 border-zinc-200 dark:border-zinc-700 font-black text-xs tracking-[0.2em] bg-zinc-50 dark:bg-zinc-800 ${PREMIUM_ROUNDING_MD} text-orange-600 focus-visible:ring-orange-500 shadow-sm`} />
                                </TechLabel>
                            </Card>
                        </div>

                        {/* Control Header (Desktop Only) */}
                        <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.4 }} className="hidden md:block min-w-0">
                            <Card className={`p-2.5 xl:p-3 ${CARD_BASE} ${PREMIUM_ROUNDING_MD} grid grid-cols-12 gap-2.5 xl:gap-3 items-end relative overflow-hidden`}>
                                <div className={`absolute top-0 left-0 w-1.5 h-full ${ACCENT_GRADIENT}`} />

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
                                    <TechLabel label="Client Designation" icon={UserIcon}>
                                        <SmartAccountTrigger
                                            ref={desktopAccountTriggerRef}
                                            value={selectedAccount ? { id: selectedAccount.id, title: selectedAccount.title } : null}
                                            onClick={() => setDesktopAccOpen(true)}
                                            onClear={() => handleAccountSelect(null)}
                                            onKeyDown={(e) => handleTabJump(e, [sourceInvoiceBtnRef, desktopFirstAssignBtnRef])}
                                            placeholder="Identify Customer..."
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
                        </motion.div>

                        {/* Transaction Bar */}
                        <AnimatePresence>
                            {selectedAccount && (
                                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                                    <Card className={`p-2.5 ${PREMIUM_GRADIENT} text-zinc-900 dark:text-white ${PREMIUM_ROUNDING_MD} border border-zinc-200 dark:border-zinc-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between relative gap-3`}>
                                        <div className={`absolute inset-0 opacity-[0.03] dark:opacity-10 ${ACCENT_GRADIENT}`} style={{ mixBlendMode: 'overlay' }} />
                                        <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-6 relative z-10 w-full md:w-auto">
                                            <div className="space-y-0.5 border-b md:border-b-0 border-zinc-100 dark:border-zinc-800 pb-1.5 md:pb-0">
                                                <div className="text-[8px] uppercase font-black text-zinc-400 dark:text-zinc-500 tracking-widest">Source Document</div>
                                                <Button ref={sourceInvoiceBtnRef} variant="ghost" className="h-auto p-0 text-orange-600 dark:text-orange-400 hover:text-orange-500 dark:hover:text-orange-300 font-black tracking-tighter text-sm flex items-center gap-1.5 group transition-all rounded focus-visible:ring-2 focus-visible:ring-orange-500/50" onClick={openInvoiceDialog}>
                                                    {selectedInvoice ? selectedInvoice.invoice : "SELECT SOURCE INVOICE"}
                                                    <ArrowRightLeft size={12} className="group-hover:rotate-180 transition-transform duration-500" />
                                                </Button>
                                            </div>

                                            {selectedInvoice && (
                                                <div className="grid grid-cols-2 md:flex md:items-center gap-3 md:gap-6">
                                                    <div className="w-px h-8 bg-zinc-200 dark:bg-zinc-800 hidden md:block" />
                                                    <div className="space-y-0.5">
                                                        <div className="text-[8px] uppercase font-black text-zinc-400 dark:text-zinc-500 tracking-widest">Doc Date</div>
                                                        <div className="text-zinc-600 dark:text-zinc-300 font-mono text-xs">{fmtDate(selectedInvoice.date)}</div>
                                                    </div>
                                                    <div className="w-px h-8 bg-zinc-200 dark:bg-zinc-800 hidden md:block" />
                                                    <div className="space-y-0.5">
                                                        <div className="text-[8px] uppercase font-black text-zinc-400 dark:text-zinc-500 tracking-widest">Outstanding</div>
                                                        <div className="text-orange-600 dark:text-orange-500 font-black text-xs">Rs {toNum(selectedInvoice.remaining_amount).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        <Button onClick={openInvoiceDialog} className={`h-8 px-4 bg-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 text-white hover:bg-black transition-all font-black text-[9px] uppercase tracking-widest relative z-10 w-full md:w-auto ${PREMIUM_ROUNDING_MD}`}>
                                            Search Registry
                                        </Button>
                                    </Card>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Item Grid (Desktop Only) */}
                        <div className={`hidden md:flex flex-1 overflow-hidden flex flex-col min-h-0 ${CARD_BASE} ${PREMIUM_ROUNDING_MD}`}>
                            <div className="overflow-x-auto custom-scrollbar flex-1 flex flex-col min-h-0">
                                <div className="min-w-[950px] xl:min-w-0 flex-1 flex flex-col min-h-0">
                                    <div className={`grid grid-cols-12 bg-zinc-50 dark:bg-zinc-900/80 p-2.5 border-b border-zinc-100 dark:border-zinc-800 sticky top-0 z-20 shrink-0`}>
                                        <div className="col-span-3 text-[9px] font-black uppercase tracking-widest text-zinc-500">Inventory Identification</div>
                                        <div className={hasAnyBonus ? 'col-span-1' : 'col-span-2' + " text-center text-[9px] font-black uppercase tracking-widest text-zinc-500 bg-zinc-100/30 dark:bg-zinc-950/50 -mx-1 py-0.5 rounded"}>Manifest Qty</div>
                                        {hasAnyBonus && (
                                            <div className="col-span-2 text-center text-[9px] font-black uppercase tracking-widest text-emerald-600 bg-emerald-500/5 dark:bg-green-500/10 -mx-1 py-0.5 rounded">Bonus Qty</div>
                                        )}
                                        <div className="col-span-2 text-center text-[9px] font-black uppercase tracking-widest text-orange-600 bg-orange-500/5 dark:bg-orange-500/10 -mx-1 py-0.5 rounded">Return Qty</div>
                                        <div className="col-span-1 text-center text-[9px] font-black uppercase tracking-widest text-zinc-500">Unit Val</div>
                                        <div className="col-span-1 text-center text-[9px] font-black uppercase tracking-widest text-zinc-500">Duty %</div>
                                        <div className="col-span-1 text-center text-[9px] font-black uppercase tracking-widest text-zinc-500">Dec %</div>
                                        <div className="col-span-1 text-right text-[9px] font-black uppercase tracking-widest text-zinc-500">Position Net</div>
                                        <div className="col-span-1" />
                                    </div>

                                    {/* Main Item Table Section */}
                                    <div className="flex-1 min-h-0 flex flex-col" ref={manifestRef}>
                                        <div className="flex-1 overflow-y-auto custom-scrollbar p-0.5">
                                            {rowsWithAmount.map((row, idx) => (
                                                <motion.div
                                                    key={row.id}
                                                    ref={setRowRef(row.id)}
                                                    onClick={() => selectRow(row)}
                                                    initial={{ x: -10, opacity: 0 }}
                                                    animate={{ x: 0, opacity: 1 }}
                                                    transition={{ delay: idx * 0.05 }}
                                                    className={`grid grid-cols-12 gap-2 px-2.5 py-1.5 items-center group transition-colors border-b ${
                                                        selectedRowId === row.id
                                                            ? "bg-orange-50/80 dark:bg-orange-950/25 border-orange-200 dark:border-orange-900/60 shadow-[inset_4px_0_0_0_#f97316]"
                                                            : "hover:bg-zinc-50 dark:hover:bg-zinc-800/30 border-zinc-100 dark:border-zinc-800/50"
                                                    }`}
                                                >

                                                    {/* Item Select */}
                                                    <div className="col-span-3 relative" onClick={() => selectRow(row)}>
                                                        {row.item_id && row.item_title ? (
                                                            <div className="flex flex-col">
                                                                <span className="text-xs font-black uppercase tracking-tighter truncate leading-tight dark:text-zinc-100">{row.item_title}</span>
                                                                <span className="text-[9px] font-mono text-zinc-400">ID: {row.item_id.toString().padStart(5, '0')}</span>
                                                            </div>
                                                        ) : (
                                                            <Button ref={idx === 0 ? desktopFirstAssignBtnRef : undefined} variant="outline" className={`w-full h-7 text-[9px] font-black uppercase justify-start ${PREMIUM_ROUNDING_MD} border-dashed border-zinc-300 dark:border-zinc-700 hover:border-orange-500 focus-visible:ring-2 focus-visible:ring-orange-500/50`}
                                                                onClick={() => setAssignItemDialogOpen(true)} disabled={!selectedAccount}>
                                                                <Plus size={11} className="mr-1.5 text-orange-500" />
                                                                Assign Item
                                                            </Button>
                                                        )}
                                                    </div>

                                                    {/* Manifest Qty (Sold) */}
                                                    <div className={`${hasAnyBonus ? 'col-span-1' : 'col-span-2'}`}>
                                                        <div className="text-center font-mono text-[11px] font-bold text-red-400 bg-zinc-50 dark:bg-zinc-800/50 p-0.5 border border-zinc-100 dark:border-zinc-800 tracking-tight rounded">
                                                            {row.sold_full}<span className="text-[8px] opacity-50">F</span> | {row.sold_pcs}<span className="text-[8px] opacity-50">P</span>
                                                        </div>
                                                    </div>

                                                    {/* Bonus Qty */}
                                                    {hasAnyBonus && (
                                                        <>
                                                            <div className="col-span-1">
                                                                <Input
                                                                    ref={setCellRef(row.id, "bonus_full")}
                                                                    type="number"
                                                                    value={row.bonus_full || ""}
                                                                    onFocus={() => selectRow(row)}
                                                                    onKeyDown={(e) => handleCellKeyDown(e, idx, "bonus_full")}
                                                                    onChange={e => updateRowQty(row.id, 'bonus_full', toNum(e.target.value))}
                                                                    className={`h-7 text-center font-mono text-[10px] font-black border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus-visible:ring-emerald-500 ${PREMIUM_ROUNDING_MD} dark:text-zinc-100`}
                                                                    placeholder="FULL"
                                                                />
                                                            </div>
                                                            <div className="col-span-1">
                                                                <Input
                                                                    ref={setCellRef(row.id, "bonus_pcs")}
                                                                    type="number"
                                                                    value={row.bonus_pcs || ""}
                                                                    onFocus={() => selectRow(row)}
                                                                    onKeyDown={(e) => handleCellKeyDown(e, idx, "bonus_pcs")}
                                                                    onChange={e => updateRowQty(row.id, 'bonus_pcs', toNum(e.target.value))}
                                                                    className={`h-7 text-center font-mono text-[10px] font-black border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus-visible:ring-emerald-500 ${PREMIUM_ROUNDING_MD} dark:text-zinc-100`}
                                                                    placeholder="PCS"
                                                                />
                                                            </div>
                                                        </>
                                                    )}
                                                    {/* Return Qty */}
                                                    <div className="col-span-1">
                                                        <Input
                                                            ref={setCellRef(row.id, "full")}
                                                            type="number"
                                                            value={row.full || ""}
                                                            onFocus={() => selectRow(row)}
                                                            onKeyDown={(e) => handleCellKeyDown(e, idx, "full")}
                                                            onChange={e => updateRowQty(row.id, 'full', toNum(e.target.value))}
                                                            className={`h-7 text-center font-mono text-[10px] font-black border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus-visible:ring-orange-500 ${PREMIUM_ROUNDING_MD} dark:text-zinc-100`}
                                                            placeholder="FULL"
                                                        />
                                                    </div>
                                                    <div className="col-span-1">
                                                        <Input
                                                            ref={setCellRef(row.id, "pcs")}
                                                            type="number"
                                                            value={row.pcs || ""}
                                                            onFocus={() => selectRow(row)}
                                                            onKeyDown={(e) => handleCellKeyDown(e, idx, "pcs")}
                                                            onChange={e => updateRowQty(row.id, 'pcs', toNum(e.target.value))}
                                                            className={`h-7 text-center font-mono text-[10px] font-black border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus-visible:ring-orange-500 ${PREMIUM_ROUNDING_MD} dark:text-zinc-100`}
                                                            placeholder="PCS"
                                                        />
                                                    </div>

                                                    {/* Rate */}
                                                    <div className="col-span-1">
                                                        <Input
                                                            ref={setCellRef(row.id, "rate")}
                                                            type="number"
                                                            value={row.rate || ""}
                                                            onFocus={() => selectRow(row)}
                                                            onKeyDown={(e) => handleCellKeyDown(e, idx, "rate")}
                                                            onChange={e => setRows(p => p.map(r => r.id === row.id ? { ...r, rate: toNum(e.target.value) } : r))}
                                                            className={`h-7 text-right font-mono text-[10px] font-black border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus-visible:ring-emerald-500 ${PREMIUM_ROUNDING_MD} dark:text-zinc-100`}
                                                        />
                                                    </div>

                                                    {/* Duty / Tax % */}
                                                    <div className="col-span-1">
                                                        <Input
                                                            ref={setCellRef(row.id, "tax")}
                                                            type="number"
                                                            value={row.taxPercent || ""}
                                                            onFocus={() => selectRow(row)}
                                                            onKeyDown={(e) => handleCellKeyDown(e, idx, "tax")}
                                                            onChange={e => setRows(p => p.map(r => r.id === row.id ? { ...r, taxPercent: toNum(e.target.value) } : r))}
                                                            readOnly={row.taxReadOnly}
                                                            tabIndex={row.taxReadOnly ? -1 : 0}
                                                            className={`h-7 text-center font-mono text-[10px] font-bold border-zinc-200 dark:border-zinc-700 ${row.taxReadOnly ? 'bg-zinc-100/50 dark:bg-zinc-900/50 text-zinc-400' : 'bg-white dark:bg-zinc-800'} ${PREMIUM_ROUNDING_MD}`}
                                                        />
                                                    </div>

                                                    {/* Dec % (Discount) */}
                                                    <div className="col-span-1">
                                                        <Input
                                                            ref={setCellRef(row.id, "disc")}
                                                            type="number"
                                                            value={row.discPercent || ""}
                                                            onFocus={() => selectRow(row)}
                                                            onKeyDown={(e) => handleCellKeyDown(e, idx, "disc")}
                                                            onChange={e => setRows(p => p.map(r => r.id === row.id ? { ...r, discPercent: toNum(e.target.value) } : r))}
                                                            readOnly={row.discReadOnly}
                                                            tabIndex={row.discReadOnly ? -1 : 0}
                                                            className={`h-7 text-center font-mono text-[10px] font-bold border-zinc-200 dark:border-zinc-700 ${row.discReadOnly ? 'bg-zinc-100/50 dark:bg-zinc-900/50 text-zinc-400' : 'bg-white dark:bg-zinc-800'} ${PREMIUM_ROUNDING_MD}`}
                                                        />
                                                    </div>

                                                    {/* Total Position */}
                                                    <div className="col-span-1 text-right">
                                                        <div className="font-black text-xs tracking-tighter text-zinc-800 dark:text-zinc-100">Rs {row.amount.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</div>
                                                    </div>

                                                    {/* Action Column */}
                                                    <div className="col-span-1 flex items-center justify-center gap-1">
                                                        {row.item_id && (
                                                            <button
                                                                title="Inventory Context"
                                                                className="opacity-0 group-hover:opacity-100 h-6 w-6 flex items-center justify-center text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10 transition-all cursor-pointer rounded-full"
                                                                onClick={() => { setSelectedRowItemId(row.item_id); setInventoryContextOpen(true); }}>
                                                                <Info size={11} />
                                                            </button>
                                                        )}
                                                        <button className="opacity-0 group-hover:opacity-100 h-6 w-6 flex items-center justify-center text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-all cursor-pointer rounded-full"
                                                            onClick={() => setRows(p => p.filter(r => r.id !== row.id))}>
                                                            <Trash2 size={11} />
                                                        </button>
                                                    </div>
                                                </motion.div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Table Actions */}
                            <div className="p-2 border-t border-zinc-100 dark:border-zinc-800 flex gap-2 bg-zinc-50/50 dark:bg-zinc-900/50 shrink-0">
                                <Button variant="outline" size="sm" className={`h-7 text-[9px] font-black uppercase ${PREMIUM_ROUNDING_MD} border-zinc-200 dark:border-zinc-700 hover:border-orange-500 hover:bg-orange-50 dark:hover:bg-orange-500/10 dark:text-zinc-200 px-2.5`}
                                    onClick={() => setRows(p => [getEmptyRow(), ...p])}>
                                    <Plus size={11} className="mr-1.5 text-orange-500" />
                                    Initialize Item Position
                                </Button>
                                <Button variant="outline" size="sm" className={`h-7 text-[9px] font-black uppercase ${PREMIUM_ROUNDING_MD} border-zinc-200 dark:border-zinc-700 hover:border-orange-500 hover:bg-orange-50 dark:hover:bg-orange-500/10 dark:text-zinc-200 px-2.5`}
                                    onClick={() => setAssignItemDialogOpen(true)} disabled={!selectedAccount}>
                                    <Package size={11} className="mr-1.5 text-orange-500" />
                                    Assign Item (Bulk)
                                </Button>
                                <Button variant="outline" size="sm" className={`h-7 text-[9px] font-black uppercase ${PREMIUM_ROUNDING_MD} border-zinc-200 dark:border-zinc-700 hover:border-zinc-800 dark:hover:border-zinc-300 dark:text-zinc-200 px-2.5`}
                                    onClick={() => setRows([getEmptyRow()])}>
                                    <RotateCcw size={11} className="mr-1.5 text-zinc-400" />
                                    Purge Workspace
                                </Button>
                            </div>

                            {/* Sales Detail Cards (Context Registry) - Desktop */}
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
                        </div>

                        {/* Item Cards (Mobile Only) */}
                        <div className="md:hidden space-y-3 pb-24">

                            <div className="flex justify-between items-center px-1">
                                <h3 className="text-xs font-black uppercase tracking-widest text-zinc-500 flex items-center gap-1.5">
                                    <Package size={13} /> Item Registry
                                </h3>
                                <div className="flex gap-2">
                                    <Button size="sm" variant="outline" onClick={() => setRows(p => [getEmptyRow(), ...p])} className="h-7 rounded-full border-zinc-200 dark:border-zinc-800 text-zinc-500 bg-zinc-50 dark:bg-zinc-900 font-bold text-[9px] uppercase px-2.5">
                                        <Plus size={11} className="mr-1 opacity-50" /> Add Row
                                    </Button>
                                    <Button size="sm" variant="outline" onClick={() => setAssignItemDialogOpen(true)} disabled={!selectedAccount} className="h-7 rounded-full border-orange-500/30 text-orange-600 bg-orange-50 dark:bg-orange-500/10 font-bold text-[9px] uppercase px-2.5">
                                        <Package size={11} className="mr-1" /> Assign Items
                                    </Button>
                                </div>
                            </div>

                            {rowsWithAmount.map((row, idx) => (
                                <Card key={row.id} onClick={() => { setFocusedRowId(row.id); setSelectedRowItemId(row.item_id); }}
                                    className={`${CARD_BASE} ${PREMIUM_ROUNDING_MD} p-3 space-y-2.5 relative overflow-hidden ${focusedRowId === row.id ? 'ring-2 ring-orange-500/50 border-orange-500/50' : ''}`}>
                                    {row.item_id ? (
                                        <div className="flex justify-between items-start">
                                            <div className="flex flex-col">
                                                <span className="text-xs font-black uppercase tracking-tight leading-none mb-0.5">{row.item_title}</span>
                                                <span className="text-[9px] font-mono text-zinc-400"># {row.item_id.toString().padStart(5, '0')}</span>
                                            </div>
                                            <button onClick={() => setRows(p => p.filter(r => r.id !== row.id))} className="text-zinc-300 hover:text-rose-500">
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="flex justify-between items-center">
                                            <Button variant="outline" className={`h-8 text-[10px] font-black uppercase flex-1 ${PREMIUM_ROUNDING_MD} border-dashed border-zinc-300 dark:border-zinc-700 hover:border-orange-500`}
                                                onClick={() => setAssignItemDialogOpen(true)} disabled={!selectedAccount}>
                                                <Plus size={12} className="mr-1.5 text-orange-500" />
                                                Assign Item to Position
                                            </Button>
                                            <button onClick={() => setRows(p => p.filter(r => r.id !== row.id))} className="ml-2.5 text-zinc-300 hover:text-rose-500">
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    )}

                                    <div className="grid grid-cols-2 gap-2.5">
                                        <div className="space-y-1">
                                            <div className="text-[8px] font-black uppercase text-zinc-400">Return (Full / PCS)</div>
                                            <div className="flex items-center gap-1">
                                                <Input type="number" placeholder="F" value={row.full || ""}
                                                    onFocus={() => { setFocusedRowId(row.id); setSelectedRowItemId(row.item_id); }}
                                                    onChange={e => updateRowQty(row.id, 'full', toNum(e.target.value))} className="h-8 text-xs font-black text-center" />
                                                <Input type="number" placeholder="P" value={row.pcs || ""}
                                                    onFocus={() => { setFocusedRowId(row.id); setSelectedRowItemId(row.item_id); }}
                                                    onChange={e => updateRowQty(row.id, 'pcs', toNum(e.target.value))} className="h-8 text-xs font-black text-center" />
                                            </div>
                                        </div>

                                        {hasAnyBonus && (
                                            <div className="space-y-1">
                                                <div className="text-[8px] font-black uppercase text-emerald-500">Bonus Return</div>
                                                <div className="flex items-center gap-1">
                                                    <Input type="number" placeholder="F" value={row.bonus_full || ""}
                                                        onFocus={() => { setFocusedRowId(row.id); setSelectedRowItemId(row.item_id); }}
                                                        onChange={e => updateRowQty(row.id, 'bonus_full', toNum(e.target.value))} className="h-8 text-xs font-black text-center border-emerald-500/30" />
                                                    <Input type="number" placeholder="P" value={row.bonus_pcs || ""}
                                                        onFocus={() => { setFocusedRowId(row.id); setSelectedRowItemId(row.item_id); }}
                                                        onChange={e => updateRowQty(row.id, 'bonus_pcs', toNum(e.target.value))} className="h-8 text-xs font-black text-center border-emerald-500/30" />
                                                </div>
                                            </div>
                                        )}

                                        <div className="space-y-1">
                                            <div className="text-[8px] font-black uppercase text-zinc-400">Return Rate</div>
                                            <Input type="number" value={row.rate || ""}
                                                onFocus={() => { setFocusedRowId(row.id); setSelectedRowItemId(row.item_id); }}
                                                onChange={e => setRows(p => p.map(r => r.id === row.id ? { ...r, rate: toNum(e.target.value) } : r))} className="h-8 text-xs font-black text-right border-zinc-200" />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2.5 pb-1">
                                        <div className="space-y-1">
                                            <div className="text-[8px] font-black uppercase text-zinc-400">Duty %</div>
                                            <Input type="number" value={row.taxPercent || ""}
                                                onFocus={() => { setFocusedRowId(row.id); setSelectedRowItemId(row.item_id); }}
                                                onChange={e => setRows(p => p.map(r => r.id === row.id ? { ...r, taxPercent: toNum(e.target.value) } : r))}
                                                readOnly={row.taxReadOnly} className={`h-8 text-xs font-bold text-center ${row.taxReadOnly ? 'bg-zinc-50 dark:bg-zinc-900 text-zinc-400 opacity-70' : ''}`} />
                                        </div>
                                        <div className="space-y-1">
                                            <div className="text-[8px] font-black uppercase text-zinc-400">Dec %</div>
                                            <Input type="number" value={row.discPercent || ""}
                                                onFocus={() => { setFocusedRowId(row.id); setSelectedRowItemId(row.item_id); }}
                                                onChange={e => setRows(p => p.map(r => r.id === row.id ? { ...r, discPercent: toNum(e.target.value) } : r))}
                                                readOnly={row.discReadOnly} className={`h-8 text-xs font-bold text-center ${row.discReadOnly ? 'bg-zinc-50 dark:bg-zinc-900 text-zinc-400 opacity-70' : ''}`} />
                                        </div>
                                    </div>

                                    <div className="flex justify-between items-center pt-1 border-t border-zinc-50 dark:border-zinc-800/50">
                                        <div className="text-[8px] font-black uppercase text-zinc-400">Position Net</div>
                                        <div className="text-xs font-black text-zinc-800 dark:text-zinc-100 italic">Rs {row.amount.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</div>
                                    </div>
                                </Card>
                            ))}

                            {/* Mobile Audit Summary */}
                            <motion.div initial={{ y: 20, opacity: 0 }} whileInView={{ y: 0, opacity: 1 }} viewport={{ once: true }} transition={{ duration: 0.5 }}>
                                <Card className={`p-3 ${PREMIUM_GRADIENT} border border-zinc-200 dark:border-zinc-800 ${PREMIUM_ROUNDING_MD} space-y-2.5 shadow-lg`}>
                                    <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-800 pb-1.5">
                                        <div className="text-[9px] uppercase font-black text-zinc-400 tracking-widest flex items-center gap-1.5">
                                            <Calculator size={12} /> Audit Summary
                                        </div>
                                        <div className="text-xs font-black text-zinc-800 dark:text-zinc-100">
                                            ITEMS: {rowsWithAmount.filter(r => r.item_id).length}
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="space-y-0.5">
                                            <div className="text-[8px] uppercase font-bold text-zinc-500">Position Net</div>
                                            <div className="text-base font-black italic">Rs {totals.gross.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</div>
                                        </div>
                                        <div className="text-right space-y-0.5">
                                            <div className="text-[8px] uppercase font-bold text-zinc-500 text-orange-600 dark:text-orange-400">Net Refund</div>
                                            <div className="text-base font-black text-orange-600 dark:text-orange-400 italic">Rs {totals.net.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</div>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3 pt-1.5">
                                        <div className="space-y-0.5">
                                            <div className="text-[8px] font-black uppercase text-zinc-400">Cash Refund</div>
                                            <Input type="number" value={refundAmount || ""} onChange={e => setRefundAmount(toNum(e.target.value))} className="h-8 text-xs font-black text-right bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700" />
                                        </div>
                                        <div className="text-right space-y-0.5">
                                            <div className="text-[8px] font-black uppercase text-zinc-400">Tax Impact</div>
                                            <div className="text-xs font-bold text-rose-500">Rs {totals.tax.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</div>
                                        </div>
                                    </div>
                                </Card>
                            </motion.div>

                            {/* Mobile Item Details */}
                            {rowsWithAmount.some(r => r.item_id && r.id === focusedRowId) && (
                                <div className="space-y-2 pt-1.5">
                                    <div className="text-[9px] font-black uppercase text-zinc-400 tracking-widest px-1">Active Item Intelligence</div>
                                    <div className="w-full px-1">
                                        {rowsWithAmount.filter(r => r.item_id && r.id === focusedRowId).map((row) => (
                                            <ItemDetailCard key={row.id} row={row} />
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* ── COMMAND CENTER (Desktop Sidebar) ── */}
                    <div className="hidden md:flex w-full lg:w-72 xl:w-80 flex-col gap-2.5 md:h-full shrink-0 min-w-0">
                        <Card className={`p-0 ${PREMIUM_GRADIENT} ${PREMIUM_ROUNDING_MD} border-zinc-200 dark:border-zinc-800 shadow-md flex-1 flex flex-col justify-between relative overflow-hidden group/auditor max-h-full min-h-0`}>
                            <div className="absolute top-0 right-0 p-3 opacity-[0.02] text-zinc-900 dark:text-white pointer-events-none">
                                <Calculator size={90} />
                            </div>

                            <div className="overflow-y-auto min-h-0 custom-scrollbar p-3 flex-1 space-y-2.5">
                                <div className="border-b border-zinc-200 dark:border-zinc-800 pb-2">
                                    <h3 className="text-[9px] font-black uppercase tracking-[0.3em] text-zinc-500 dark:text-zinc-500 mb-2 flex items-center gap-1.5">
                                        <Calculator size={11} className="text-orange-500" />
                                        Financial Audit
                                    </h3>
                                    <div className="space-y-1.5">
                                        <div className="flex justify-between items-end">
                                            <span className="text-[9px] uppercase font-bold text-zinc-400">Return Subtotal</span>
                                            <span className="text-xs font-black font-mono tracking-tighter text-zinc-900 dark:text-white">
                                                Rs {totals.net.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-2.5">
                                    <div className="grid grid-cols-2 gap-2.5">
                                        <div className="space-y-0.5">
                                            <div className="text-[8px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest flex items-center gap-1">
                                                <BadgePercent size={9} />
                                                Tax Rev
                                            </div>
                                            <div className="text-xs font-bold text-zinc-800 dark:text-zinc-100 font-mono tracking-tighter">
                                                + {totals.tax.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                                            </div>
                                        </div>
                                        <div className="space-y-0.5 text-right">
                                            <div className="text-[8px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest flex justify-end items-center gap-1">
                                                <ArrowDownToLine size={9} className="text-rose-500" />
                                                Disc Rec
                                            </div>
                                            <div className="text-xs font-bold text-rose-600 dark:text-rose-400 font-mono tracking-tighter">
                                                - {totals.disc.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                                            </div>
                                        </div>
                                    </div>

                                    <TechLabel label="Extra Discount" icon={BadgePercent}>
                                        <div className="relative">
                                            <Input type="number" value={extraDiscount || ""} onChange={e => handleExtraDiscountChange(toNum(e.target.value))}
                                                className={`h-8 bg-zinc-50 dark:bg-white/5 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white font-bold text-xs px-3 ${PREMIUM_ROUNDING_MD} focus-visible:ring-orange-500`} placeholder="0.00" />
                                        </div>
                                    </TechLabel>

                                    <div className="bg-orange-600 text-white p-2.5 rounded-lg space-y-0.5">
                                        <div className="text-[8px] font-black uppercase opacity-75">Net Return Amount</div>
                                        <div className="text-2xl font-black tracking-tighter flex items-baseline gap-1">
                                            <span className="text-sm opacity-30 font-sans">Rs</span>
                                            {(totals.net - extraDiscount).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                                        </div>
                                    </div>

                                    <div className="h-px bg-zinc-100 dark:bg-zinc-800" />

                                    <div className="grid grid-cols-2 gap-2.5">
                                        <div className="space-y-0.5">
                                            <div className="text-[8px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">
                                                Previous Balance
                                            </div>
                                            <div className="text-[11px] font-bold text-zinc-800 dark:text-zinc-100 font-mono tracking-tighter">
                                                {fmtBalance(previousBalance, false)}
                                            </div>
                                        </div>
                                        <div className="space-y-0.5 text-right">
                                            <div className="text-[8px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">
                                                New Balance
                                            </div>
                                            <div className="text-[11px] font-bold text-zinc-800 dark:text-zinc-100 font-mono tracking-tighter">
                                                {fmtBalance(previousBalance - (totals.net - extraDiscount) + refundAmount, false)}
                                            </div>
                                        </div>
                                    </div>

                                    {(outstandingBalance !== null || creditBalance !== null || advanceBalance !== null) && (
                                        <div className="h-px bg-zinc-100 dark:bg-zinc-800" />
                                    )}
                                    {outstandingBalance !== null && (
                                        <div className="flex items-center justify-between">
                                            <span className="text-[8px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">Outstanding</span>
                                            <span className="text-[9px] font-bold text-rose-500 font-mono">Rs {outstandingBalance.toLocaleString(undefined, { minimumFractionDigits: 0 })}</span>
                                        </div>
                                    )}
                                    {creditBalance !== null && (
                                        <div className="flex items-center justify-between">
                                            <span className="text-[8px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">Credit Balance</span>
                                            <span className="text-[9px] font-bold text-emerald-500 font-mono">Rs {creditBalance.toLocaleString(undefined, { minimumFractionDigits: 0 })}</span>
                                        </div>
                                    )}
                                    {advanceBalance !== null && (
                                        <div className="flex items-center justify-between">
                                            <span className="text-[8px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">Advance Balance</span>
                                            <span className="text-[9px] font-bold text-sky-500 font-mono">Rs {advanceBalance.toLocaleString(undefined, { minimumFractionDigits: 0 })}</span>
                                        </div>
                                    )}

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

                                    {isPaidInvoice ? (
                                        <TechLabel label="Immediate Cash Refund" icon={ArrowRightLeft}>
                                            <div className="relative">
                                                <Input type="number" value={refundAmount || ""} onChange={e => setRefundAmount(toNum(e.target.value))}
                                                    className={`h-8 bg-zinc-50 dark:bg-white/5 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white font-black text-sm tracking-tighter px-3 ${PREMIUM_ROUNDING_MD} focus-visible:ring-orange-500`} placeholder="0.00" />
                                            </div>
                                        </TechLabel>
                                    ) : (
                                        <div className="bg-zinc-900 dark:bg-black p-2.5 rounded-lg border border-zinc-800 space-y-1">
                                            <div className="text-[8px] font-black text-zinc-400 uppercase tracking-widest flex items-center gap-1.5">
                                                <ShieldCheck size={11} className="text-orange-500" />
                                                Balance Adjustment Protocol
                                            </div>
                                            <div className="text-[10px] font-bold text-zinc-400 leading-tight italic">
                                                Return credited to ledger.
                                            </div>
                                        </div>
                                    )}

                                    {refundAmount > 0 && (
                                        <div className="pt-1.5 border-t border-zinc-100 dark:border-zinc-800 space-y-1.5">
                                            <div className="text-[8px] font-black text-emerald-600 uppercase tracking-widest flex items-center gap-1.5">
                                                <RotateCcw size={11} /> Disbursement Account
                                            </div>
                                            <div className="max-h-[120px] overflow-y-auto pr-1 custom-scrollbar">
                                                <div className="grid grid-cols-1 gap-1.5">
                                                    {paymentAccounts?.map(acc => (
                                                        <button key={acc.id} onClick={() => setSelectedPaymentAccountId(acc.id.toString())}
                                                            className={`flex items-center justify-between p-2 rounded-md border transition-all ${
                                                                selectedPaymentAccountId === acc.id.toString() 
                                                                ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600' 
                                                                : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'
                                                            }`}>
                                                            <span className="text-[10px] font-black uppercase tracking-tight">{acc.title}</span>
                                                            <div className={`w-2.5 h-2.5 rounded-full border-2 ${
                                                                selectedPaymentAccountId === acc.id.toString()
                                                                ? 'bg-emerald-500 border-emerald-500'
                                                                : 'border-zinc-300 dark:border-zinc-700'
                                                            }`} />
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    )}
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
                                            Execute Return
                                        </>
                                    )}
                                </Button>

                                <Button variant="outline" className={`w-full h-7.5 ${PREMIUM_ROUNDING_MD} font-black uppercase tracking-widest text-[9px] text-zinc-500 border-zinc-200 dark:border-zinc-800 transition-all hover:bg-zinc-100 dark:hover:bg-zinc-800`}
                                    onClick={() => router.get("/sales-return")}>
                                    Terminate Session
                                </Button>
                            </div>
                        </Card>
                    </div>
                </main>

                {/* Mobile Sticky Footer */}
                <div className={`md:hidden fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border-t border-zinc-200 dark:border-zinc-800 p-4 z-50 shadow-[0_-8px_30px_rgb(0,0,0,0.1)] transition-transform duration-300 ${showStickyFooter ? 'translate-y-0' : 'translate-y-full'}`}>
                    <div className="flex items-center justify-between gap-4 mb-3">
                        <div className="flex flex-col">
                            <div className="text-[10px] text-zinc-500 uppercase font-black tracking-wider mb-0.5">Net Disbursement</div>
                            <div className="text-2xl font-black text-orange-600 dark:text-orange-400 leading-none">
                                <span className="text-sm font-bold mr-1">Rs</span>
                                {totals.net.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                            </div>
                        </div>
                        <Button onClick={handleSave} className="h-12 px-6 bg-orange-600 hover:bg-orange-700 text-white shadow-lg shadow-orange-500/20 rounded-xl font-black text-sm uppercase tracking-wider transition-all active:scale-95" disabled={isSaving}>
                            {isSaving ? <RotateCcw size={16} className="mr-2 animate-spin" /> : <CheckCircle2 size={16} className="mr-2" />}
                            {isSaving ? "PROCESSING..." : "EXECUTE RETURN"}
                        </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                        <div className="flex flex-col items-center">
                            <span className="text-[9px] uppercase text-zinc-400 font-bold">Items Count</span>
                            <span className="text-xs font-black text-zinc-700 dark:text-zinc-300">{rows.filter(r => r.item_id).length} Pos</span>
                        </div>
                        <div className="flex flex-col items-center border-l border-zinc-100 dark:border-zinc-800">
                            <span className="text-[9px] uppercase text-zinc-400 font-bold">Tax Impact</span>
                            <span className="text-xs font-black text-zinc-700 dark:text-zinc-300">Rs {totals.tax.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</span>
                        </div>
                    </div>
                </div>

                {/* ── ASSIGN ITEM DIALOG (Method B) ── */}
                <Dialog open={assignItemDialogOpen} onOpenChange={setAssignItemDialogOpen}>
                    <DialogContent className={`max-w-[95vw] md:max-w-4xl w-full md:w-[900px] border-none bg-transparent shadow-none p-0`}>
                        <DialogTitle className="hidden">Bulk Item Assignment</DialogTitle>
                        <DialogDescription className="hidden">Select multiple items to add to the return manifest from the customer's purchase history.</DialogDescription>
                        <Card className={`${PREMIUM_GRADIENT} border border-zinc-200 dark:border-zinc-800 shadow-2xl p-0 overflow-hidden ${PREMIUM_ROUNDING}`}>
                            <div className="p-4 md:p-6 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 flex flex-col md:flex-row md:justify-between md:items-center relative z-10 gap-4">
                                <div className="space-y-1">
                                    <div className="text-[10px] font-black text-orange-600 dark:text-orange-500 uppercase tracking-[0.4em]">Inventory Catalog</div>
                                    <h2 className="text-sm md:text-xl font-black text-zinc-900 dark:text-white tracking-tighter uppercase whitespace-nowrap">PURCHASED BY: {selectedAccount?.title}</h2>
                                </div>
                                <div className="relative w-full md:w-64">
                                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
                                    <Input placeholder="SEARCH CATALOG..." value={assignSearch} onChange={e => setAssignSearch(e.target.value)}
                                        className={`h-10 bg-white dark:bg-white/5 border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-white font-mono text-[10px] tracking-widest pl-10 focus-visible:ring-orange-500 ${PREMIUM_ROUNDING_MD}`} />
                                </div>
                            </div>

                            {/* Active invoice lock indicator */}
                            {activeAssignSaleId && (
                                <div className="px-4 py-2 bg-orange-500/10 border-b border-orange-500/20 flex items-center gap-2">
                                    <span className="text-[9px] font-black text-orange-600 uppercase tracking-widest">🔒 Locked to Invoice:</span>
                                    <span className="text-[10px] font-mono font-black text-orange-600">{activeAssignInvoiceNo}</span>
                                    <span className="text-[9px] text-orange-500/70 ml-1">— Items from other invoices are disabled</span>
                                </div>
                            )}
                            <div className="max-h-[450px] overflow-auto p-4 custom-scrollbar relative z-10 grid grid-cols-1 md:grid-cols-2 gap-3">
                                {customerItems.filter(ci => !assignSearch || ci.item?.title.toLowerCase().includes(assignSearch.toLowerCase()) || ci.invoice_no?.toLowerCase().includes(assignSearch.toLowerCase())).map((ci, idx) => {
                                    const returnablePcs = toNum(ci.returnable_pcs ?? ci.total_pcs);
                                    const alreadyReturnedPcs = toNum(ci.already_returned_pcs ?? 0);
                                    const isFullyReturnedItem = returnablePcs <= 0;

                                    const isLocked = (activeAssignSaleId !== null && ci.sale_id !== activeAssignSaleId) || isFullyReturnedItem;
                                    const isSelected = selectedAssignIds.includes(ci.id);
                                    const isPartiallyReturnedItem = alreadyReturnedPcs > 0 && returnablePcs > 0;

                                    return (
                                    <motion.div key={ci.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.02 }}
                                        title={
                                            isFullyReturnedItem 
                                                ? "This item has already been fully returned on this invoice." 
                                                : isLocked 
                                                    ? `Only items from invoice ${activeAssignInvoiceNo} can be selected together.` 
                                                    : undefined
                                        }
                                        className={`flex items-center gap-4 p-3 border ${
                                            isSelected ? 'border-orange-500 bg-orange-500/5' :
                                            isFullyReturnedItem ? 'border-rose-200/50 bg-rose-50/10 dark:bg-rose-950/5 opacity-50 cursor-not-allowed' :
                                            isLocked ? 'border-zinc-100 dark:border-zinc-800/50 bg-zinc-100/50 dark:bg-zinc-900/30 opacity-40 cursor-not-allowed' :
                                            'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-white/5 cursor-pointer'
                                        } ${PREMIUM_ROUNDING_MD} transition-all group`}
                                        onClick={() => !isLocked && toggleAssignSelection(ci)}>
                                        <Checkbox
                                            checked={isSelected}
                                            disabled={isLocked}
                                            onCheckedChange={() => !isLocked && toggleAssignSelection(ci)}
                                            className="border-zinc-300 dark:border-zinc-700 data-[state=checked]:bg-orange-500 disabled:opacity-30" />
                                        <div className="flex-1 min-w-0">
                                            <div className="flex justify-between items-start mb-1">
                                                <div className={`text-11px font-black uppercase truncate tracking-tighter ${
                                                    isFullyReturnedItem ? 'text-zinc-400 line-through' : 'text-zinc-900 dark:text-white'
                                                }`}>{ci.item?.title}</div>
                                                <div className="flex items-center gap-1.5">
                                                    {isFullyReturnedItem && (
                                                        <span className="text-[8px] font-black uppercase tracking-widest text-red-500 bg-red-500/10 px-1 rounded">Returned</span>
                                                    )}
                                                    {isPartiallyReturnedItem && (
                                                        <span className="text-[8px] font-black uppercase tracking-widest text-orange-500 bg-orange-500/10 px-1 rounded">{returnablePcs} Pcs Left</span>
                                                    )}
                                                    <div className="text-[9px] font-mono font-black text-orange-500 bg-orange-500/10 px-1.5 py-0.5 rounded">{ci.invoice_no}</div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-3 text-[11px] font-mono font-bold text-zinc-600">
                                                <span>Sold: Rs {toNum(ci.last_trade_price).toLocaleString()}</span>
                                                <span className="w-px h-2 bg-zinc-200 dark:bg-zinc-800" />
                                                <span>Qty: {toNum(ci.qty_carton)}ctn {toNum(ci.qty_pcs)}pcs</span>
                                            </div>
                                            <div className="text-[10px] font-mono text-zinc-600/100 mt-1 uppercase">Purchased: <span className="text-zinc-600 dark:text-zinc-300 font-bold">{fmtDate(ci.date)}</span></div>
                                        </div>
                                    </motion.div>
                                    );
                                })}
                            </div>

                            <div className="p-4 bg-zinc-50 dark:bg-zinc-900/50 border-t border-zinc-100 dark:border-zinc-800 flex justify-between items-center relative z-10">
                                <div className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">
                                    {selectedAssignIds.length} Items Selected for Identification
                                </div>
                                <div className="flex gap-3">
                                    <Button variant="ghost" className="h-9 text-[10px] font-black uppercase text-zinc-500" onClick={() => { setAssignItemDialogOpen(false); setSelectedAssignIds([]); setActiveAssignSaleId(null); setActiveAssignInvoiceNo(""); setActiveAssignInvoiceDate(""); }}>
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

                {/* ── SOURCE DOCUMENT SELECTION A── */}
                <Dialog open={invoiceDialogOpen} onOpenChange={setInvoiceDialogOpen}>
                    <DialogContent className={`max-w-[95vw] md:max-w-4xl w-full md:w-[900px] border-none bg-transparent shadow-none p-0`}>
                        <DialogTitle className="hidden">Source Document Registry</DialogTitle>
                        <DialogDescription className="hidden">Search and select previous sales invoices to populate the return manifest.</DialogDescription>
                        <Card className={`${PREMIUM_GRADIENT} border border-zinc-200 dark:border-zinc-800 shadow-[0_0_80px_rgba(0,0,0,0.15)] dark:shadow-[0_0_80px_rgba(0,0,0,0.5)] p-0 overflow-hidden ${PREMIUM_ROUNDING}`}>
                            <div className="absolute inset-0 opacity-[0.03] dark:opacity-5 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]" />
                            <div className="p-4 md:p-6 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 flex flex-col md:flex-row md:justify-between md:items-center relative z-10 gap-4">
                                <div className="space-y-1">
                                    <div className="text-[10px] font-black text-orange-600 dark:text-orange-500 uppercase tracking-[0.4em]">Registry Search</div>
                                    <h2 className="text-sm md:text-xl font-black text-zinc-900 dark:text-white tracking-tighter uppercase leading-tight">DOCUMENT SOURCE: <br className="md:hidden" /> {selectedAccount?.title}</h2>
                                </div>
                                <div className="relative w-full md:w-64">
                                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
                                    <Input autoFocus placeholder="SEARCH BY ID OR DATE..." value={invoiceSearch} onChange={e => setInvoiceSearch(e.target.value)}
                                        className={`h-10 bg-white dark:bg-white/5 border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-white font-mono text-[10px] tracking-widest pl-10 focus-visible:ring-orange-500 ${PREMIUM_ROUNDING_MD}`} />
                                </div>
                            </div>

                            <div className="max-h-[500px] overflow-auto p-4 custom-scrollbar relative z-10">
                                {loadingInvoices ? (
                                    <div className="flex flex-col items-center justify-center py-20 gap-4">
                                        <div className={`w-8 h-8 border-4 border-orange-500 border-t-transparent animate-spin ${PREMIUM_ROUNDING}`} />
                                        <div className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest animate-pulse">Scanning Cloud Repository...</div>
                                    </div>
                                ) : filteredInvoices.map((inv, idx) => {
                                    const isFullyReturned = inv.status === 'Returned' || !!inv.is_fully_returned || inv.returnable_pcs === 0;
                                    const isPartialReturn = !isFullyReturned && (inv.status === 'Partial Return' || (inv.returnable_pcs !== undefined && inv.returnable_pcs > 0));
                                    return (
                                    <motion.button key={inv.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.03 }}
                                        disabled={isFullyReturned}
                                        className={`w-full text-left p-4 mb-3 flex flex-col md:flex-row md:items-center justify-between group border transition-all ${
                                            isFullyReturned 
                                                ? 'bg-zinc-100/70 dark:bg-zinc-900/40 border-zinc-200 dark:border-zinc-800 opacity-50 cursor-not-allowed pointer-events-none'
                                                : 'bg-zinc-50 dark:bg-white/5 border-zinc-100 dark:border-zinc-800 hover:border-orange-500 active:scale-[0.99] cursor-pointer'
                                        } ${PREMIUM_ROUNDING_MD} gap-4 md:gap-0`}
                                        onClick={() => !isFullyReturned && handleSelectInvoice(inv)}>
                                        <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-8">
                                            <div className="flex justify-between md:block items-center">
                                                <div className="space-y-1">
                                                    <div className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest leading-none">ID#</div>
                                                    <div className={`text-lg font-black tracking-tighter ${
                                                        isFullyReturned ? 'text-zinc-400 line-through' : 'text-zinc-900 dark:text-white group-hover:text-orange-500 transition-colors'
                                                    }`}>{inv.invoice}</div>
                                                </div>
                                                <div className="md:hidden">
                                                    <SignalBadge 
                                                        text={isFullyReturned ? 'Returned' : isPartialReturn ? 'Partial Return' : inv.status} 
                                                        type={isFullyReturned ? 'red' : isPartialReturn ? 'orange' : inv.status === 'Completed' ? 'green' : 'blue'} 
                                                    />
                                                </div>
                                            </div>
                                            <div className="w-full md:w-px h-px md:h-8 bg-zinc-200 dark:bg-zinc-800" />
                                            <div className="flex justify-between md:block items-center">
                                                <div className="space-y-1">
                                                    <div className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest leading-none">Registry Date</div>
                                                    <div className="text-xs font-mono font-bold text-zinc-600 dark:text-zinc-300">{fmtDate(inv.date)}</div>
                                                </div>
                                                <div className="hidden md:block">
                                                    <SignalBadge 
                                                        text={isFullyReturned ? 'Returned' : isPartialReturn ? 'Partial Return' : inv.status} 
                                                        type={isFullyReturned ? 'red' : isPartialReturn ? 'orange' : inv.status === 'Completed' ? 'green' : 'blue'} 
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between md:justify-end gap-0 md:gap-8 md:pr-4 bg-orange-500/5 md:bg-transparent -mx-4 -mb-4 md:mx-0 md:mb-0 p-4 md:p-0 border-t md:border-t-0 border-orange-500/10 md:border-transparent">
                                            <div className="space-y-1 text-left md:text-right">
                                                <div className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest leading-none">Net Value</div>
                                                <div className={`text-sm md:text-base font-black leading-none ${isFullyReturned ? 'text-zinc-400 line-through' : 'text-zinc-900 dark:text-white'}`}>Rs {toNum(inv.net_total).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</div>
                                            </div>
                                            <div className="space-y-1 text-right min-w-[100px] md:min-w-[120px]">
                                                <div className="text-[10px] font-black text-orange-600 dark:text-orange-500 uppercase tracking-widest leading-none">Outstanding</div>
                                                <div className={`text-lg md:text-xl font-black leading-none tracking-tighter ${isFullyReturned ? 'text-zinc-400 line-through' : 'text-orange-600 dark:text-orange-500'}`}>Rs {toNum(inv.remaining_amount).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</div>
                                            </div>
                                            {!isFullyReturned ? (
                                                <ChevronRight size={18} className="text-zinc-300 dark:text-zinc-700 group-hover:text-orange-500 transition-colors hidden md:block" />
                                            ) : (
                                                <span className="text-[10px] font-black uppercase text-red-500 bg-red-500/10 px-2.5 py-1 rounded-md tracking-wider hidden md:block border border-red-500/20">Returned</span>
                                            )}
                                        </div>
                                    </motion.button>
                                    );
                                })}
                            </div>
                        </Card>
                    </DialogContent>
                </Dialog>

                {/* Inventory Context Dialog */}
                <Dialog open={inventoryContextOpen} onOpenChange={setInventoryContextOpen}>
                    <DialogContent className="max-w-sm p-0 overflow-hidden border-zinc-200 dark:border-zinc-800">
                        <DialogTitle className="sr-only">Inventory Context</DialogTitle>
                        <DialogDescription className="sr-only">Stock and pricing details for the selected item</DialogDescription>
                        {(() => {
                            const details = customerItems.find(ci => ci.item_id === selectedRowItemId);
                            return (
                                <div className="relative overflow-hidden">
                                    {/* Header */}
                                    <div className="flex items-center gap-3 px-5 py-4 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900">
                                        <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
                                            <Package size={16} className="text-blue-500" />
                                        </div>
                                        <div>
                                            <div className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Inventory Context</div>
                                            <div className="text-xs font-black text-zinc-800 dark:text-zinc-100 uppercase tracking-tight">
                                                {details?.item?.title ?? 'Loading...'}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Body */}
                                    <div className="p-5 space-y-4">
                                        {!details ? (
                                            <div className="text-[10px] font-bold text-zinc-400 uppercase italic text-center py-4">No item data available.</div>
                                        ) : (
                                            <>
                                                {/* SKU */}
                                                <div className="flex items-center justify-between">
                                                    <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">SKU Registry</span>
                                                    <span className="text-xs font-mono font-bold text-zinc-700 dark:text-zinc-300">{details.item_id.toString().padStart(6, '0')}</span>
                                                </div>

                                                {/* Unit Config */}
                                                <div className="flex items-center justify-between">
                                                    <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Unit Config</span>
                                                    <span className="text-sm font-bold tracking-tighter text-zinc-800 dark:text-zinc-200">
                                                        1 × {toNum(details.item?.packing_qty || details.item?.packing_full || 1)} PCS
                                                    </span>
                                                </div>

                                                {/* Shelf Stock */}
                                                <div className="flex items-center justify-between">
                                                    <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Shelf Stock</span>
                                                    <span className="text-sm font-bold tracking-tighter text-emerald-600">
                                                        {toNum(details.item?.stock_1).toLocaleString()} <span className="text-[10px] opacity-60">PCS</span>
                                                    </span>
                                                </div>

                                                {/* Historical Price */}
                                                <div className="bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-100 dark:border-zinc-800 rounded-lg p-3 flex justify-between items-center">
                                                    <span className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Historical Price</span>
                                                    <span className="text-sm font-black text-zinc-800 dark:text-zinc-100 font-mono">
                                                        Rs {toNum(details.last_trade_price).toFixed(2)}
                                                    </span>
                                                </div>
                                            </>
                                        )}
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

                {/* Smart Customer Selection Dialog (F1) */}
                <SmartAccountDialog
                    open={desktopAccOpen}
                    onOpenChange={setDesktopAccOpen}
                    context="sales_return"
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
                        saleId={successData.saleId}
                        customerName={successData.customerName}
                        totalAmount={successData.totalAmount}
                        countItems={successData.itemCount}
                        countFull={successData.totalFull}
                        countPcs={successData.totalPcs}
                        totalDiscount={successData.totalDiscount}
                        type="create"
                        onReturn={() => {
                            setShowSuccessDialog(false);
                            router.get("/sales-return/create");
                        }}
                    />
                )}

            </SidebarInset>
        </SidebarProvider>
    );
}
