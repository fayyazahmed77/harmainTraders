import React, { useState, useMemo, useEffect, useRef } from "react";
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
import ReactSelect from "react-select";
import { router, usePage } from "@inertiajs/react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { BreadcrumbItem } from "@/types";
import { Trash2, Plus, ListRestart, RotateCcw, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Wallet, Save, ListOrdered, CheckCircle2, Printer, ArrowRight, MoreVertical, AlertTriangle, X, Check, Eye, Search, Box, PackageSearch, Receipt, TrendingDown } from "lucide-react";
import { ItemSelectionDialog } from "./components/ItemSelectionDialog";
import { PurchaseItemIntelligenceDock } from "./components/PurchaseItemIntelligenceDock";
import { PriceUpdateDialog } from "./components/PriceUpdateDialog";
import { roundTradePrice, formatAmount } from "@/lib/format-utils";
import { SuccessSummaryDialog } from "./components/SuccessSummaryDialog";
import { PurchasePaymentDialog } from "./components/PurchasePaymentDialog";
import { useAppearance } from "@/hooks/use-appearance";
import { Calendar } from "@/components/ui/calendar"
import { Checkbox } from "@/components/ui/checkbox"
import { ButtonGroup } from "@/components/ui/button-group";
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectLabel,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import { CalendarIcon } from "lucide-react"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils";
/**
 * Local screenshot path (you uploaded this file).
 * The system will convert this into a URL if needed.
 */


// ───────────────────────────────────────────
// Breadcrumbs
// ───────────────────────────────────────────
const breadcrumbs: BreadcrumbItem[] = [
    { title: "Purchase", href: "/purchase" },
    { title: "Edit Invoice", href: "" },
];

const ACCENT_GRADIENT = "bg-gradient-to-br from-orange-400 via-orange-500 to-orange-600";

// ───────────────────────────────────────────
// Types
// ───────────────────────────────────────────
interface Item {
    id: number;
    title: string;
    is_active?: boolean | number;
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
    total_stock_pcs?: number;
    category?: string;
    last_purchase_rate?: number;
    // any other fields you may have
}
interface Account {
    id: number;
    code: number;
    title: string;
    type: string;
    purchase: string;
    ats_type: string;
    ats_percentage: string;
    category: string;
    saleman_id: number;
    opening_balance: number;
    item_category: number;
    aging_days: number;
    credit_limit: number;
    account_category?: {
        id: number;
        name: string;
        percentage: string | number;
    };
    current_balance?: number | string;
    account_type?: {
        id: number;
        name: string;
    };
}
interface RowData {
    id: number;
    item_id: number | null;
    full: number; // full cartons
    pcs: number; // single pcs
    bonus_full: number;
    bonus_pcs: number;
    rate: number | string;
    discPercent: number | string;
    trade_price: number;
    amount: number;
    last_purchase_rate?: number;
}
interface PriceUpdateInfo {
    item_id: number;
    title: string;
    net_rate: number;
    old_trade_price: number;
    new_trade_price: number;
    markup_percent: number;
    markup_amount: number;
    retail_price: number;
    is_changed?: boolean;
}
interface Saleman {
    id: number;
    name?: string;
    shortname?: string;

}
interface MessageLine {
    id: number;
    messageline: string;
}
interface Option {
    value: string;
    label: string;
    code?: string;
}
interface SplitPayment {
    [key: string]: any;
    id: number | string;
    payment_account_id: string;
    amount: number;
    payment_method: string;
    cheque_no?: string;
    cheque_date?: string;
    clear_date?: string;
    voucher_no?: string;
}

interface PurchaseProps {
    purchase: any;
    items: Item[];
    accounts: Account[];
    salemans: Saleman[];
    firms: Firm[];
    nextInvoiceNo: string;
    paymentAccounts: Account[];
    messageLines?: MessageLine[];
    customerCheques?: any[];
    availableCheques?: any[];
}
interface Firm {
    id: number;
    name: string;
    defult: number;
}
// ───────────────────────────────────────────
// Util helpers
// ───────────────────────────────────────────
const toNumber = (v: any) => {
    const n = Number(v);
    return Number.isNaN(n) ? 0 : n;
};

const FieldWrapper = ({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) => (
    <div className={`relative ${className}`}>
        <label className="absolute -top-2 left-3 px-2 bg-white dark:bg-[#0a0a0a] text-[11px] font-medium text-gray-600 z-10 leading-none">
            {label}
        </label>
        <div>
            {children}
        </div>
    </div>
);

// ───────────────────────────────────────────
// Component
// ───────────────────────────────────────────
export default function PurchaseEdit({
    purchase,
    items,
    accounts,
    salemans,
    firms,
    nextInvoiceNo,
    paymentAccounts,
    messageLines,
    customerCheques = [],
    availableCheques = []
}: PurchaseProps) {
    const { appearance } = useAppearance();
    const isDark = appearance === "dark";
    const selectBg = isDark ? '#0a0a0a' : '#ffffff';
    const selectBorder = isDark ? '#262626' : '#e5e7eb';

    // Mobile specific states
    const [showMobileDetails, setShowMobileDetails] = useState(false);
    const [showInfoPanel, setShowInfoPanel] = useState(true);
    const [showStickyFooter, setShowStickyFooter] = useState(true);
    const [lastScrollY, setLastScrollY] = useState(0);

    // Success Dialog State
    const [showSuccessDialog, setShowSuccessDialog] = useState(false);
    const [successData, setSuccessData] = useState<{
        supplierName: string;
        totalItems: number;
        totalFull: number;
        totalPcs: number;
        gross: number;
        discount: number;
        net: number;
        purchaseId?: number;
    } | null>(null);

    // Price Update Confirmation Dialog State
    const [showPriceDialog, setShowPriceDialog] = useState(false);
    const [priceUpdates, setPriceUpdates] = useState<PriceUpdateInfo[]>([]);

    // Item Selection Dialog State
    const [itemDialogOpen, setItemDialogOpen] = useState(false);
    const [itemSearch, setItemSearch] = useState("");
    const [activeRowId, setActiveRowId] = useState<number | null>(null);

    // Pay Now / Settlement States
    const [isPayNow, setIsPayNow] = useState<boolean>(() => Boolean(purchase?.splits && purchase.splits.length > 0));
    const [showPaymentDialog, setShowPaymentDialog] = useState(false);
    const [paymentSplits, setPaymentSplits] = useState<SplitPayment[]>(() => {
        if (purchase?.splits && purchase.splits.length > 0) {
            return purchase.splits.map((s: any) => ({
                ...s,
                id: s.id || Date.now() + Math.random(),
                payment_account_id: s.payment_account_id ? String(s.payment_account_id) : "",
                amount: toNumber(s.amount),
                payment_method: s.payment_method || "Cash",
            }));
        }
        return [];
    });
    const [updatePricesAfterPayment, setUpdatePricesAfterPayment] = useState(false);
    const [priceUpdateConfirmed, setPriceUpdateConfirmed] = useState(false);
    const [commitAfterPriceDialog, setCommitAfterPriceDialog] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const isSubmittingRef = React.useRef(false);

    const handlePostPriceUpdate = (update: boolean) => {
        setUpdatePricesAfterPayment(update);
        setPriceUpdateConfirmed(true);
        setShowPriceDialog(false);
        if (commitAfterPriceDialog) {
            setCommitAfterPriceDialog(false);
            submitPurchase(update);
            return;
        }
        if (isPayNow) {
            if (paymentSplits.length === 0) addPaymentSplit();
            setShowPaymentDialog(true);
        } else {
            submitPurchase(update);
        }
    };

    const addPaymentSplit = () => {
        setPaymentSplits((prev) => [
            ...prev,
            {
                id: Date.now() + Math.random(),
                payment_account_id: "",
                amount: 0,
                payment_method: "Cash",
            },
        ]);
    };

    const removePaymentSplit = (id: number | string) => {
        setPaymentSplits((prev) => prev.filter((s) => s.id !== id));
    };

    const updatePaymentSplit = (id: number | string, field: string, value: any) => {
        setPaymentSplits((prev) =>
            prev.map((s) => (s.id === id ? { ...s, [field]: value } : s))
        );
    };

    // Sidebar & UI Toggles
    const [showRightSidebar, setShowRightSidebar] = useState(true);

    // Keyboard shortcut for Registry (F2)
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "F2") {
                e.preventDefault();
                setItemDialogOpen(true);
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, []);

    // Filter scroll for sticky footer visibility
    useEffect(() => {
        const handleScroll = () => {
            const currentScrollY = window.scrollY;
            // Scroll down: Show, Scroll up: Hide
            if (currentScrollY > lastScrollY && currentScrollY > 100) {
                setShowStickyFooter(true);
            } else if (currentScrollY < lastScrollY) {
                setShowStickyFooter(false);
            }
            setLastScrollY(currentScrollY);
        };

        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, [lastScrollY]);

    // Header / meta fields
    const initialSupplier = React.useMemo(() => {
        if (purchase?.supplier_id && accounts) {
            return accounts.find(a => Number(a.id) === Number(purchase.supplier_id)) ?? null;
        }
        return null;
    }, [purchase?.supplier_id, accounts]);

    const [open, setOpen] = React.useState(false)
    const [date, setDate] = React.useState<Date | undefined>(purchase?.date ? new Date(purchase.date) : new Date())
    const [markupPercentage, setMarkupPercentage] = useState<string | number>(
        () => initialSupplier?.account_category?.percentage ?? (purchase?.supplier as any)?.account_category?.percentage ?? 0
    );
    const [creditLimit, setCreditLimit] = useState<number | "">(() => {
        const cl = initialSupplier?.credit_limit ?? (purchase?.supplier as any)?.credit_limit;
        return typeof cl === "number" ? cl : cl ? Number(cl) : "";
    });
    const [creditDays, setCreditDays] = useState<number>(
        () => initialSupplier?.aging_days ?? (purchase?.supplier as any)?.aging_days ?? 0
    );
    const [invoiceNo, setInvoiceNo] = useState<string>(purchase?.invoice ?? nextInvoiceNo);
    const [salesman, setSalesman] = useState<number | null>(purchase?.salesman_id ?? null);
    const [cashCredit, setCashCredit] = useState<string>(purchase?.cash_credit ?? "CREDIT");
    const [accountType, setAccountType] = useState<Option | null>(() => {
        if (purchase?.supplier_id && accounts) {
            const acc = accounts.find(a => Number(a.id) === Number(purchase.supplier_id));
            if (acc) return { value: String(acc.id), label: `${acc.title}${acc.code ? ` (${acc.code})` : ""}` };
        }
        return null;
    });
    const [selectedAccountInfo, setSelectedAccountInfo] = useState<{ id: number; title: string; code?: string | null } | null>(() => {
        if (purchase?.supplier_id && accounts) {
            const acc = accounts.find(a => Number(a.id) === Number(purchase.supplier_id));
            if (acc) return { id: acc.id, title: acc.title, code: acc.code ?? null };
        }
        if (purchase?.supplier) {
            return { id: purchase.supplier.id, title: purchase.supplier.title, code: purchase.supplier.code ?? null };
        }
        return null;
    });
    const [accountDialogOpen, setAccountDialogOpen] = useState<boolean>(false);

    const handleSelectSupplier = (selectedAccount: SmartAccount | null) => {
        if (selectedAccount) {
            const id = selectedAccount.id;
            const label = `${selectedAccount.title}${selectedAccount.code ? ` (${selectedAccount.code})` : ""}`;
            setAccountType({ value: String(id), label });
            setSelectedAccountInfo({ id, title: selectedAccount.title, code: selectedAccount.code ?? null });
            setCreditDays(selectedAccount.aging_days ?? 0);
            setCreditLimit(
                typeof selectedAccount.credit_limit === "number"
                    ? selectedAccount.credit_limit
                    : selectedAccount.credit_limit
                    ? Number(selectedAccount.credit_limit)
                    : ""
            );
            setMarkupPercentage(selectedAccount.account_category?.percentage ?? 0);
            setSalesman(selectedAccount.saleman_id ?? null);

            // Fetch Supplier Balance On-Demand
            axios.get(`/account/${id}/balance?role=purchase&exclude_bill_id=${purchase.id}`).then((res) => {
                const effBal = res.data.effective_previous_balance !== undefined
                    ? toNumber(res.data.effective_previous_balance)
                    : getEffectivePreviousBalance(res.data.balance, id);
                const avail = res.data.advance_breakdown
                    ? toNumber(res.data.advance_breakdown.applicable_advance)
                    : Math.max(0, -effBal);
                setSupplierBalance(effBal);
                setAdvanceAvailable(effBal);
                setApplicableAdvance(avail);
                const isOriginal = Number(id) === Number(purchase?.supplier_id);
                setUseAdvance(isOriginal ? Boolean((purchase as any)?.has_advance_allocated) : avail > 0);
            }).catch((err) => {
                console.error("Failed to fetch balance", err);
                setSupplierBalance(0);
                setAdvanceAvailable(0);
                setApplicableAdvance(0);
                setUseAdvance(false);
            });
        } else {
            setAccountType(null);
            setSelectedAccountInfo(null);
            setCreditDays(0);
            setCreditLimit("");
            setMarkupPercentage(0);
            setSalesman(null);
            setSupplierBalance(0);
            setAdvanceAvailable(0);
            setApplicableAdvance(0);
            setUseAdvance(false);
        }
    };
    const [courier, setCourier] = useState<number>(toNumber(purchase?.courier_charges));
    const [extraDiscount, setExtraDiscount] = useState<number>(toNumber(purchase?.extra_discount));
    const [printOption, setPrintOption] = useState<"big" | "small">("big");
    const [selectedMessageId, setSelectedMessageId] = useState<string>(purchase?.message_line_id?.toString() ?? "0");
    const [selectedFirmId, setSelectedFirmId] = useState<string>(() => {
        if (purchase?.firm_id) return purchase.firm_id.toString();
        const defaultFirm = firms?.find(f => f.defult === 1);
        return defaultFirm ? defaultFirm.id.toString() : "";
    });

    const [advanceAvailable, setAdvanceAvailable] = useState<number>(0);
    const [applicableAdvance, setApplicableAdvance] = useState<number>(toNumber((purchase as any)?.applied_advance_amount));
    const [useAdvance, setUseAdvance] = useState<boolean>(Boolean((purchase as any)?.has_advance_allocated));
    const [supplierBalance, setSupplierBalance] = useState<number>(0);

    const getEffectivePreviousBalance = (fetchedBalance: number, supId?: number | string | null) => {
        const isOriginalSupplier = Number(supId) === Number(purchase?.supplier_id);
        if (!isOriginalSupplier) {
            return Number(fetchedBalance) || 0;
        }
        const origNet = Math.max(0, toNumber(purchase?.net_total) - toNumber(purchase?.extra_discount));
        const nonAdvPaid = toNumber((purchase as any)?.checkout_paid_amount) + toNumber((purchase as any)?.manual_payment_paid_amount);
        return Math.round((Number(fetchedBalance) || 0) - (origNet - nonAdvPaid));
    };

    useEffect(() => {
        const supId = purchase?.supplier_id;
        if (supId) {
            axios.get(`/account/${supId}/balance?role=purchase&exclude_bill_id=${purchase.id}`).then(res => {
                const effBal = res.data.effective_previous_balance !== undefined
                    ? toNumber(res.data.effective_previous_balance)
                    : getEffectivePreviousBalance(res.data.balance, supId);
                const avail = res.data.advance_breakdown
                    ? toNumber(res.data.advance_breakdown.applicable_advance)
                    : Math.max(0, -effBal);
                setSupplierBalance(effBal);
                setAdvanceAvailable(effBal);
                setApplicableAdvance(avail);
            }).catch(err => {
                console.error("Failed to fetch balance", err);
            });
        }
    }, [purchase?.supplier_id, purchase?.id]);

    const accountTypeOptions: Option[] = useMemo(() => {
        return accounts.map((a) => ({
            value: String(a.id),
            label: `${a.title}${a.code ? ` (${a.code})` : ""}`,
        }));
    }, [accounts]);

    // Check if over credit limit


    const salemanMap = React.useMemo(() => {
        const m = new Map<number, string>();
        salemans?.forEach((s) => {
            const name = s.name ?? s.shortname ?? String(s.id);
            m.set(s.id, name);
        });
        return m;
    }, [salemans]);

    const itemOptions = React.useMemo(() => {
        return items
            .filter((it) => it.is_active !== false && (it.is_active as any) !== 0 && (it.is_active as any) !== '0')
            .map((it) => ({
                value: it.id,
                label: `${it.title} ${it.short_name ? `(${it.short_name})` : ""}`,
            }));
    }, [items]);

    const filteredItems = React.useMemo(() => {
        const q = itemSearch.toLowerCase();

        // Only active items for purchase
        const activeItems = items.filter(
            (it) => it.is_active !== false && (it.is_active as any) !== 0 && (it.is_active as any) !== '0'
        );

        // Filter logic
        const filtered = activeItems.filter((it) =>
            it.title.toLowerCase().includes(q) ||
            (it.short_name?.toLowerCase().includes(q)) ||
            (it.company?.toLowerCase().includes(q)) ||
            (it.category?.toLowerCase().includes(q)) ||
            String(it.id).includes(q)
        );

        // Sort logic: Prioritize startsWidth matches, then alphabetical
        return filtered.sort((a, b) => {
            const aTitle = a.title.toLowerCase();
            const bTitle = b.title.toLowerCase();

            const aStarts = aTitle.startsWith(q);
            const bStarts = bTitle.startsWith(q);

            if (aStarts && !bStarts) return -1;
            if (!aStarts && bStarts) return 1;

            return aTitle.localeCompare(bTitle);
        });
    }, [items, itemSearch]);

    // Start with one empty row instead of loading all items
    const getEmptyRow = (): RowData => ({
        id: Date.now() + Math.random(),
        item_id: null,
        full: 0,
        pcs: 0,
        bonus_full: 0,
        bonus_pcs: 0,
        rate: 0,
        discPercent: 0,
        trade_price: 0,
        amount: 0,
        last_purchase_rate: 0, // Store last purchase rate for warning
    });

    const [rows, setRows] = useState<RowData[]>(() => {
        if (purchase && purchase.items && purchase.items.length > 0) {
            return purchase.items.map((pi: any) => {
                const item = items.find(it => Number(it.id) === Number(pi.item_id));
                // Recover discount percentage from absolute discount value (subtotal is gross line amount)
                let discPercent = 0;
                if (toNumber(pi.subtotal) > 0 && toNumber(pi.discount) > 0) {
                    discPercent = (toNumber(pi.discount) / toNumber(pi.subtotal)) * 100;
                }
                
                return {
                    id: Date.now() + Math.random(),
                    item_id: pi.item_id,
                    full: toNumber(pi.qty_carton),
                    pcs: toNumber(pi.qty_pcs),
                    bonus_full: toNumber(pi.bonus_qty_carton ?? 0),
                    bonus_pcs: toNumber(pi.bonus_qty_pcs ?? 0),
                    rate: toNumber(pi.trade_price),
                    discPercent: Math.round(discPercent * 100) / 100,
                    trade_price: toNumber(item?.trade_price ?? pi.trade_price),
                    amount: toNumber(pi.subtotal),
                    last_purchase_rate: toNumber(item?.last_purchase_rate ?? 0)
                };
            });
        }
        return [getEmptyRow()];
    });

    // Function to load all items
    const loadAllItems = () => {
        const activeItems = items.filter(
            (it) => it.is_active !== false && (it.is_active as any) !== 0 && (it.is_active as any) !== '0'
        );
        const allItemRows: RowData[] = activeItems.map((it) => {
            const baseRate = toNumber(it.trade_price ?? it.retail ?? 0);
            const packing = toNumber(it.packing_full ?? it.packing_qty ?? 1);
            const amount = 0; // Starts at 0

            return {
                id: Date.now() + it.id + Math.random(),
                item_id: it.id,
                full: 0,
                pcs: 0,
                bonus_full: 0,
                bonus_pcs: 0,
                rate: baseRate,
                discPercent: toNumber(it.discount ?? 0),
                trade_price: toNumber(it.trade_price ?? baseRate),
                amount: amount,
            };
        });
        setRows(allItemRows);
    };

    // Function to reset to one empty row
    const resetRows = () => {
        setRows([getEmptyRow()]);
        setSelectedItemId(null);
    };

    // Track the currently selected item for displaying info
    const [selectedItemId, setSelectedItemId] = useState<number | null>(null);
    const [lastPurchaseInfo, setLastPurchaseInfo] = useState<any>(null);
    const [loadingPurchaseInfo, setLoadingPurchaseInfo] = useState(false);

    const handleProductFocus = (itemId: number) => {
        if (selectedItemId === itemId) return;
        
        setSelectedItemId(itemId);
        setLoadingPurchaseInfo(true);
        axios.get(`/api/purchase/last-purchase-info?item_id=${itemId}`)
            .then(res => setLastPurchaseInfo(res.data))
            .catch(err => {
                console.error(err);
                setLastPurchaseInfo(null);
            })
            .finally(() => setLoadingPurchaseInfo(false));
    };

    // ───────────────────────────────────────────
    // Row operations
    // ───────────────────────────────────────────
    const addRow = () => {
        setRows((prev) => [
            getEmptyRow(),
            ...prev,
        ]);
    };

    const removeRow = (id: number) => {
        setRows((prev) => prev.filter((r) => r.id !== id));
    };

    const updateRow = (id: number, patch: Partial<RowData>) => {
        setRows((prev) =>
            prev.map((r) => (r.id === id ? { ...r, ...patch } : r))
        );
    };

    // When an item selected, auto-fill its rate, trade_price, tax, disc
    const handleSelectItem = async (rowId: number, itemId: number) => {
        const selected = items.find((it) => Number(it.id) === Number(itemId));
        if (!selected) return;

        const baseRate = toNumber(selected.trade_price ?? selected.retail ?? 0);
        const disc = toNumber(selected.discount ?? 0);
        const tradePrice = toNumber(selected.trade_price ?? baseRate);

        // Initial update with base rate
        updateRow(rowId, { item_id: itemId, rate: baseRate, discPercent: disc, trade_price: tradePrice });

        // Set this item as the selected one to display info below
        setSelectedItemId(itemId);

        // Fetch last purchase info
        setLoadingPurchaseInfo(true);
        try {
            const response = await axios.get(`/api/purchase/last-purchase-info?item_id=${itemId}`);
            setLastPurchaseInfo(response.data);

            // Update row with last purchase rate as the default rate if available
            if (response.data?.previous_retail_price) {
                const lastPrice = toNumber(response.data.previous_retail_price);
                if (lastPrice > 0) {
                    updateRow(rowId, {
                        rate: lastPrice,
                        last_purchase_rate: lastPrice
                    });
                }
            }
        } catch (error) {
            console.error('Failed to fetch last purchase info:', error);
            setLastPurchaseInfo(null);
        } finally {
            setLoadingPurchaseInfo(false);
        }
    };

    // Recalculate a row amount whenever rate/full/pcs/bonus changes
    const recalcRowAmount = (row: RowData, item?: Item) => {
        const packing = Math.max(1, toNumber(item?.packing_full || item?.packing_qty || 1));
        const rate = toNumber(row.rate);
        const pcPrice = Math.ceil(rate / packing);

        // Amount = (Full Items * Full Rate) + (PCS * PC Price)
        const amount = (toNumber(row.full) * rate) + (toNumber(row.pcs) * pcPrice);
        return isFinite(amount) ? Math.round(amount) : 0;
    };

    // Get the currently selected item details
    const selectedItem = useMemo(() => {
        if (!selectedItemId) return null;
        return items.find((it) => Number(it.id) === Number(selectedItemId)) ?? null;
    }, [selectedItemId, items]);

    // update amounts when rows change
    const rowsWithComputed = useMemo(() => {
        return rows.map((r) => {
            const item = items.find((it) => Number(it.id) === Number(r.item_id)) ?? undefined;
            const amount = recalcRowAmount(r, item);
            return { ...r, amount };
        });
    }, [rows, items]);

    const {
        selectedRowId,
        setRowRef,
        setCellRef,
        selectRow,
        handleCellKeyDown,
        focusRowAtIndex,
    } = useInvoiceRowNavigation({
        rows: rowsWithComputed,
        isModalOpen:
            itemDialogOpen ||
            accountDialogOpen ||
            showPaymentDialog ||
            showPriceDialog ||
            showSuccessDialog,
        onRowFocus: (row) => {
            if (row.item_id) handleProductFocus(row.item_id);
        },
    });

    const [dockDismissed, setDockDismissed] = useState(false);

    const activeDockRow = useMemo(
        () => rows.find((r) => r.id === selectedRowId && r.item_id !== null) ?? null,
        [rows, selectedRowId]
    );

    const activeDockItem = useMemo(
        () => (activeDockRow ? items.find((it) => it.id === activeDockRow.item_id) ?? null : null),
        [activeDockRow, items]
    );

    useEffect(() => {
        if (selectedRowId !== null) {
            setDockDismissed(false);
        }
    }, [selectedRowId]);

    const desktopAccountTriggerRef = useRef<HTMLButtonElement>(null);
    const mobileAccountTriggerRef = useRef<HTMLButtonElement>(null);
    const desktopFirstItemBtnRef = useRef<HTMLButtonElement>(null);

    // Edit page auto-focus: focus first item row's Full qty input on load
    useEffect(() => {
        const timer = setTimeout(() => {
            if (rowsWithComputed.some((r) => r.item_id !== null)) {
                focusRowAtIndex(0, "full");
            } else {
                scheduleVisibleFocus([desktopFirstItemBtnRef, desktopAccountTriggerRef, mobileAccountTriggerRef], { delayMs: 0 });
            }
        }, 80);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // ───────────────────────────────────────────
    // Totals & Invoice summary
    // ───────────────────────────────────────────
    const totals = useMemo(() => {
        let gross = 0;
        let discTotal = 0;
        let totalFull = 0;
        let totalPcs = 0;
        let totalItems = 0;

        rowsWithComputed.forEach((r) => {
            const amount = r.amount;
            gross += amount;

            const disc = (toNumber(r.discPercent) / 100) * amount;
            discTotal += disc;

            if (r.item_id) {
                totalItems++;
                totalFull += toNumber(r.full);
                totalPcs += toNumber(r.pcs);
            }
        });

        const prevBal = advanceAvailable > 0 ? advanceAvailable : 0;
        const cashReceived = 0;

        const roundedGross = Math.round(gross);
        const roundedDisc = Math.round(discTotal);

        const billNet = Math.max(0, roundedGross - roundedDisc);
        const netPayable = Math.max(0, billNet + courier - extraDiscount);

        const absAdvance = applicableAdvance > 0 ? applicableAdvance : Math.max(0, -advanceAvailable);
        const appliedAdvance = useAdvance ? Math.min(netPayable, absAdvance) : 0;
        const remainingAdvance = Math.max(0, absAdvance - appliedAdvance);
        const nonAdvanceAlreadyPaid = toNumber((purchase as any)?.checkout_paid_amount) + toNumber((purchase as any)?.manual_payment_paid_amount);
        const netSettlement = Math.max(0, netPayable - appliedAdvance - nonAdvanceAlreadyPaid);

        const finalNetPayable = prevBal + netSettlement;

        return {
            gross: roundedGross,
            discTotal: roundedDisc,
            courier: courier,
            extraDiscount: extraDiscount,
            billNet: billNet,
            netPayable: netPayable,
            net: billNet + courier,
            appliedAdvance,
            remainingAdvance,
            netSettlement,
            previousBalance: prevBal,
            finalNetPayable: finalNetPayable,
            cashReceived,
            totalReceivable: finalNetPayable,
            totalFull,
            totalPcs,
            totalItems
        };
    }, [rowsWithComputed, items, courier, extraDiscount, advanceAvailable, applicableAdvance, useAdvance, purchase]);
    // Check if over credit limit
    const isOverLimit = useMemo(() => {
        if (typeof creditLimit !== "number") return false;
        if (!totals) return false;
        return totals.net > creditLimit;
    }, [creditLimit, totals]);

    // Global Keyboard Shortcuts (F4 / Alt+C -> Payment Settlement Dialog, F9 / Ctrl+Enter -> Update Purchase)
    const handleSaveRef = React.useRef<() => void>(() => {});
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // F4 or Alt+C: Toggle / Open Payment Settlement Dialog
            if (e.key === "F4" || (e.altKey && (e.key === "c" || e.key === "C"))) {
                e.preventDefault();
                const next = !isPayNow;
                setIsPayNow(next);
                if (next && paymentSplits.length === 0) {
                    addPaymentSplit();
                }
                setShowPaymentDialog(true);
                return;
            }

            // F9 or Ctrl+Enter (when no modal is open): Update Purchase using latest state via ref
            if (
                (e.key === "F9" || (e.ctrlKey && e.key === "Enter")) &&
                !showPaymentDialog &&
                !showPriceDialog &&
                !showSuccessDialog &&
                !itemDialogOpen &&
                !accountDialogOpen
            ) {
                e.preventDefault();
                if (!isSubmittingRef.current) {
                    handleSaveRef.current();
                }
                return;
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isPayNow, paymentSplits.length, showPaymentDialog, showPriceDialog, showSuccessDialog, itemDialogOpen, accountDialogOpen]);

    // ───────────────────────────────────────────
    // Simple renderer / layout
    // ───────────────────────────────────────────
    const submitPurchase = (updatePrices: boolean) => {
        if (isSubmittingRef.current) return;
        isSubmittingRef.current = true;
        setIsSubmitting(true);

        const payload = {
            date: date ? date.toISOString().slice(0, 10) : null,
            invoice: invoiceNo,

            supplier_id: accountType?.value ? Number(accountType.value) : null,
            salesman_id: salesman,
            firm_id: selectedFirmId ? Number(selectedFirmId) : null,
            no_of_items: rowsWithComputed.length,

            gross_total: totals.gross,
            discount_total: totals.discTotal,
            extra_discount: extraDiscount,
            courier_charges: totals.courier,
            net_total: totals.net,
            paid_amount: (isPayNow ? paymentSplits.reduce((acc, s) => acc + toNumber(s.amount), 0) : 0),
            remaining_amount: Math.max(0, totals.netSettlement - (isPayNow ? paymentSplits.reduce((acc, s) => acc + toNumber(s.amount), 0) : 0)),
            use_advance: useAdvance,
            applied_advance: useAdvance ? totals.appliedAdvance : 0,
            update_prices: updatePrices,
            print_format: printOption,
            message_line_id: selectedMessageId !== "0" ? Number(selectedMessageId) : null,

            // Payment Data
            is_pay_now: isPayNow,
            is_multi: true,
            splits: isPayNow ? paymentSplits.filter(s => toNumber(s.amount) > 0) : [],

            items: rowsWithComputed.filter(r => r.item_id !== null).map((r) => {
                const item = items.find(i => Number(i.id) === Number(r.item_id));
                const packing = toNumber(item?.packing_full || item?.packing_qty || 1);

                const totalPCS = ((toNumber(r.full) + toNumber(r.bonus_full || 0)) * packing) + toNumber(r.pcs) + toNumber(r.bonus_pcs || 0);

                const netRate = Number((toNumber(r.rate) * (1 - toNumber(r.discPercent) / 100)).toFixed(2));

                return {
                    item_id: r.item_id,
                    qty_carton: toNumber(r.full),
                    qty_pcs: toNumber(r.pcs),
                    bonus_full: toNumber(r.bonus_full || 0),
                    bonus_pcs: toNumber(r.bonus_pcs || 0),
                    total_pcs: totalPCS,
                    trade_price: toNumber(r.rate),
                    net_rate: netRate,
                    discount: (toNumber(r.discPercent) / 100) * r.amount,
                    gst_amount: 0,
                    subtotal: r.amount
                };
            })
        };

        router.put(`/purchase/${purchase.id}`, payload, {
            onSuccess: (page) => {
                isSubmittingRef.current = false;
                setIsSubmitting(false);

                // Success data for the dialog
                const newProps = page.props as unknown as PurchaseProps;
                setSuccessData({
                    supplierName: selectedAccountInfo?.title || accountType?.label || "N/A",
                    totalItems: totals.totalItems,
                    totalFull: totals.totalFull,
                    totalPcs: totals.totalPcs,
                    gross: totals.gross,
                    discount: totals.discTotal,
                    net: Math.max(0, totals.net - extraDiscount),
                    purchaseId: (page.props as any).flash?.id || purchase.id
                });

                setShowSuccessDialog(true);
                setShowPriceDialog(false); // Close price dialog if open
            },
            onError: (errors) => {
                isSubmittingRef.current = false;
                setIsSubmitting(false);
                console.error(errors);
                const msgs = Object.values(errors || {}).flat().filter(Boolean);
                alert(msgs.length > 0 ? `Failed to save purchase:\n${msgs.join("\n")}` : "Failed to save purchase. Check console for details.");
            },
            onFinish: () => {
                isSubmittingRef.current = false;
                setIsSubmitting(false);
            }
        });
    };

    const detectPriceUpdates = (): PriceUpdateInfo[] => {
        const updatesMap = new Map<number, PriceUpdateInfo>();
        let hasAnyChange = false;

        rowsWithComputed.forEach(r => {
            if (!r.item_id) return;
            const item = items.find(it => Number(it.id) === Number(r.item_id));
            if (!item) return;

            const netRate = Number((toNumber(r.rate) * (1 - toNumber(r.discPercent) / 100)).toFixed(2));
            if (netRate <= 0) return;

            const mPercent = toNumber(markupPercentage);
            const rawMarkup = (netRate * mPercent) / 100;
            const mAmount = Number(rawMarkup.toFixed(2));
            const newTP = roundTradePrice(netRate + rawMarkup);
            const currentTP = toNumber(item.trade_price);
            const isChanged = Math.abs(newTP - currentTP) > 0.01;

            if (isChanged) {
                hasAnyChange = true;
            }

            updatesMap.set(Number(r.item_id), {
                item_id: r.item_id,
                title: item.title,
                net_rate: netRate,
                old_trade_price: currentTP,
                new_trade_price: newTP,
                markup_percent: mPercent,
                markup_amount: mAmount,
                retail_price: toNumber(item.retail),
                is_changed: isChanged,
            });
        });

        return hasAnyChange ? Array.from(updatesMap.values()) : [];
    };

    const handleSave = async () => {
        if (isSubmittingRef.current) return;
        setPriceUpdateConfirmed(false);
        setCommitAfterPriceDialog(false);
        const updates = detectPriceUpdates();

        if (updates.length > 0) {
            setPriceUpdates(updates);
            setShowPriceDialog(true);
        } else {
            // Check if Pay Now is enabled but no splits
            if (isPayNow) {
                if (paymentSplits.length === 0) {
                    addPaymentSplit(); // Add one default
                }
                setShowPaymentDialog(true);
            } else {
                submitPurchase(false);
            }
        }
    };
    handleSaveRef.current = handleSave;

    return (
        <SidebarProvider
            defaultOpen={false}
            style={
                {
                    "--sidebar-width": "calc(var(--spacing) * 61)",
                    "--header-height": "calc(var(--spacing) * 12)",
                } as React.CSSProperties
            }
        >
            <AppSidebar variant="inset" />
            <SidebarInset className="bg-zinc-50 dark:bg-zinc-950 h-screen overflow-hidden flex flex-col">
                <SiteHeader breadcrumbs={breadcrumbs} />

                <div className="flex-1 flex flex-col gap-3 p-2 md:px-4 md:py-3 min-h-0 min-w-0 overflow-y-auto lg:overflow-hidden pb-20 lg:pb-3">
                    {/* Mobile Header Card (Visible only on mobile) */}
                    <Card className="block md:hidden p-0 overflow-hidden border-none shadow-md bg-white dark:bg-[#0a0a0a]">
                        <div className="p-4 bg-gradient-to-r from-orange-500/10 to-transparent dark:from-orange-500/5">
                            <div className="flex justify-between items-start mb-1">
                                <div className="space-y-0.5">
                                    <h2 className="text-xl font-bold tracking-tight dark:text-gray-100 italic">PURCHASE <span className="text-orange-600 dark:text-orange-500 font-black">INVOICE</span></h2>
                                    <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 font-medium">
                                        <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                                        {date ? date.toLocaleDateString() : "New Date"} | Inv: {invoiceNo}
                                    </div>
                                </div>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setShowMobileDetails(!showMobileDetails)}
                                    className="h-8 w-8 p-0 rounded-full border-gray-200 dark:border-gray-800"
                                >
                                    {showMobileDetails ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                </Button>
                            </div>

                            {/* Essential Main Info (Always visible on mobile) */}
                            <div className="mt-3">
                                <label className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest block mb-1">Supplier Party</label>
                                <SmartAccountTrigger
                                    ref={mobileAccountTriggerRef}
                                    value={selectedAccountInfo}
                                    onClick={() => setAccountDialogOpen(true)}
                                    onClear={() => handleSelectSupplier(null)}
                                    onKeyDown={(e) => handleTabJump(e, [desktopFirstItemBtnRef])}
                                    placeholder="Tap to Select Supplier"
                                    className="w-full h-11 border-gray-200 dark:border-gray-800 bg-white/50 dark:bg-black/20 text-sm font-bold rounded-xl"
                                />
                            </div>
                        </div>

                        {/* Expandable Details (Collapsible on mobile) */}
                        <div className={`${showMobileDetails ? 'max-h-[500px] opacity-100 p-4 border-t border-gray-100 dark:border-gray-900' : 'max-h-0 opacity-0'} overflow-hidden transition-all duration-300 grid grid-cols-2 gap-3 bg-gray-50/50 dark:bg-black/10`}>
                            <FieldWrapper label="Supplier %" className="col-span-1">
                                <Input value={markupPercentage} readOnly className="h-9 bg-transparent border-gray-200 dark:border-gray-800 font-mono text-xs" />
                            </FieldWrapper>
                            <FieldWrapper label="Credit Days" className="col-span-1">
                                <Input value={creditDays} readOnly className="h-9 bg-transparent border-gray-200 dark:border-gray-800 font-mono text-center text-xs" />
                            </FieldWrapper>
                            <FieldWrapper label="Firm" className="col-span-2">
                                <Select value={selectedFirmId} onValueChange={setSelectedFirmId}>
                                    <SelectTrigger className="w-full h-9 bg-transparent border-gray-200 dark:border-gray-800 text-xs text-left">
                                        <SelectValue placeholder="Select Firm" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {firms?.map((f) => (
                                            <SelectItem key={f.id} value={f.id.toString()}>
                                                {f.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </FieldWrapper>
                        </div>
                    </Card>

                    {/* Desktop Control Deck - Inline Sales-Style Layout */}
                    <div className="hidden md:block min-w-0 shrink-0">
                        <Card className="px-3 xl:px-4 py-3 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-sm rounded-lg flex flex-row flex-wrap xl:flex-nowrap items-end justify-between gap-2.5 xl:gap-3.5 relative overflow-hidden overflow-x-auto custom-scrollbar min-w-0">
                            <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600" />

                            {/* Purchase Date */}
                            <div className="space-y-1.5 shrink-0">
                                <label className="text-[10px] font-black uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                                    <CalendarIcon className="h-3 w-3 text-orange-500" /> Purchase Date
                                </label>
                                <Popover open={open} onOpenChange={setOpen}>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="outline"
                                            id="date-picker"
                                            className="w-32 xl:w-36 justify-between font-bold text-xs h-9 rounded-lg border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 transition-all hover:border-orange-500"
                                        >
                                            <span className="truncate">{date ? date.toLocaleDateString() : "Select date"}</span>
                                            <CalendarIcon className="h-3.5 w-3.5 opacity-60 text-orange-600 shrink-0" />
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto overflow-hidden p-0 border border-zinc-300 dark:border-zinc-700 shadow-2xl" align="start">
                                        <Calendar
                                            mode="single"
                                            selected={date}
                                            captionLayout="dropdown"
                                            onSelect={(date) => {
                                                setDate(date);
                                                setOpen(false);
                                            }}
                                        />
                                    </PopoverContent>
                                </Popover>
                            </div>

                            {/* Purchase Time */}
                            <div className="space-y-1.5 shrink-0">
                                <label className="text-[10px] font-black uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block">
                                    Purchase Time
                                </label>
                                <Input
                                    type="time"
                                    id="time-picker"
                                    step="1"
                                    defaultValue={new Date().toLocaleTimeString('en-GB', { hour12: false })}
                                    className="w-28 xl:w-32 h-9 text-xs font-mono border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 rounded-lg text-orange-600 font-bold appearance-none [&::-webkit-calendar-picker-indicator]:hidden"
                                />
                            </div>

                            {/* Supplier Select */}
                            <div className="space-y-1.5 flex-1 min-w-[170px] xl:min-w-[200px]">
                                <label className="text-[10px] font-black uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                                    <Search className="h-3 w-3 text-orange-500" /> Select Supplier
                                </label>
                                <SmartAccountTrigger
                                    ref={desktopAccountTriggerRef}
                                    value={selectedAccountInfo}
                                    onClick={() => setAccountDialogOpen(true)}
                                    onClear={() => handleSelectSupplier(null)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Tab" && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) {
                                            if (rowsWithComputed.some((r) => r.item_id !== null)) {
                                                e.preventDefault();
                                                focusRowAtIndex(0, "full");
                                            } else {
                                                handleTabJump(e, [desktopFirstItemBtnRef]);
                                            }
                                        }
                                    }}
                                    placeholder="Identify Supplier..."
                                    className="w-full bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 h-9 text-xs font-bold uppercase"
                                />
                            </div>

                            {/* Bill No */}
                            <div className="space-y-1.5 shrink-0">
                                <label className="text-[10px] font-black uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block">
                                    Bill No
                                </label>
                                <Input
                                    placeholder="Bill No"
                                    value={invoiceNo}
                                    onChange={(e) => setInvoiceNo(e.target.value)}
                                    className="w-28 xl:w-32 h-9 text-xs font-black text-center border-orange-200 dark:border-orange-900/50 bg-orange-50/40 dark:bg-orange-950/20 text-orange-600 dark:text-orange-400 rounded-lg focus:border-orange-500"
                                />
                            </div>

                            {/* Employee / Contact */}
                            <div className="space-y-1.5 shrink-0">
                                <label className="text-[10px] font-black uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block">
                                    Salesman
                                </label>
                                <Select
                                    value={salesman?.toString() || ""}
                                    onValueChange={(val) => setSalesman(val ? Number(val) : null)}
                                >
                                    <SelectTrigger className="w-28 xl:w-36 h-9 text-xs border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 rounded-lg font-bold">
                                        <SelectValue placeholder="Select..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {salemans.map((s) => (
                                            <SelectItem key={s.id} value={s.id.toString()} className="text-[10px] font-bold uppercase tracking-widest">
                                                {s.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Items Count */}
                            <div className="space-y-1.5 shrink-0">
                                <label className="text-[10px] font-black uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block">
                                    Items
                                </label>
                                <div className="w-12 xl:w-14 h-9 flex items-center justify-center font-mono text-xs font-black bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 rounded-lg">
                                    {rowsWithComputed.length}
                                </div>
                            </div>

                            {/* Markup % */}
                            <div className="space-y-1.5 shrink-0 hidden 2xl:block">
                                <label className="text-[10px] font-black uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block">
                                    Markup %
                                </label>
                                <div className="w-14 h-9 flex items-center justify-center font-mono text-xs font-black text-orange-600 bg-zinc-100/70 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 rounded-lg">
                                    {markupPercentage}
                                </div>
                            </div>

                            {/* Days */}
                            <div className="space-y-1.5 shrink-0 hidden 2xl:block">
                                <label className="text-[10px] font-black uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block">
                                    Days
                                </label>
                                <div className="w-14 h-9 flex items-center justify-center font-mono text-xs font-bold bg-zinc-100/70 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 rounded-lg">
                                    {creditDays}
                                </div>
                            </div>

                            {/* Status */}
                            <div className="space-y-1.5 shrink-0">
                                <label className="text-[10px] font-black uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block">
                                    Status
                                </label>
                                <div className="flex items-center gap-1.5 h-9 px-2.5 xl:px-3 border rounded-lg bg-emerald-500/5 border-emerald-500/20">
                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                    <span className="text-emerald-600 text-[10px] font-black uppercase tracking-widest">Active</span>
                                </div>
                            </div>
                        </Card>
                    </div>


                    {/* Mobile "Add Item" Button Section */}
                    <div className="block md:hidden pb-2">
                        <div className="flex justify-between items-center mb-2 px-1 text-orange-600">
                            <h3 className="font-semibold text-lg flex items-center gap-2">
                                <ListOrdered size={18} /> Items List
                            </h3>
                            <div className="flex gap-2">
                                <Button size="sm" variant="outline" onClick={() => setItemDialogOpen(true)} className="border-orange-200 text-orange-600 h-8 shadow-sm">
                                    <Search size={16} className="mr-1" /> Registry
                                </Button>
                                <Button size="sm" onClick={addRow} className="bg-orange-600 hover:bg-orange-700 text-white h-10 shadow-sm">
                                    <Plus size={16} className="mr-1" /> Add
                                </Button>
                            </div>
                        </div>
                    </div>

                    {/* Main Items Workspace & Right Sidebar (Sales-Style Flex Split) */}
                    <div className="flex-1 flex flex-col lg:flex-row gap-4 min-h-0 mb-0 min-w-0 items-stretch relative">

                        {/* Left Area: Items Table */}
                        <div className="flex-1 flex flex-col min-w-0 h-full">
                            <Card className="p-0 overflow-hidden gap-0 border-0 md:border shadow-none md:shadow-sm bg-transparent md:bg-card min-w-0 flex-1 flex flex-col justify-between h-full">
                                <div className="overflow-visible md:overflow-x-auto flex-1 min-h-0 flex flex-col">
                                    <div className="w-full md:min-w-[960px] flex-1 min-h-0 flex flex-col">
                                        {/* Table Header (sticky) - Desktop Only */}
                                        <div className="hidden md:grid grid-cols-12 bg-secondary/50 backdrop-blur-sm p-2 text-xs font-semibold border-b sticky top-0 z-10">
                                            <div className="col-span-3">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => setItemDialogOpen(true)}
                                                    className="h-6 gap-1 text-orange-600 hover:text-orange-700 hover:bg-orange-50 -ml-2"
                                                >
                                                    <Search size={12} />
                                                    <span>Registry / Search (F2)</span>
                                                </Button>
                                            </div>
                                            <div className="col-span-1 text-center">Full</div>
                                            <div className="col-span-1 text-center flex items-center justify-center gap-1">Pcs</div>
                                            <div className="col-span-1 text-center">B.Full</div>
                                            <div className="col-span-1 text-center">B.Pcs</div>
                                            <div className="col-span-1 text-center">Rate</div>
                                            <div className="col-span-1 text-center">Disc %</div>
                                            <div className="col-span-1 text-center">After Disc</div>
                                            <div className="col-span-1 text-right">Sub Total</div>
                                            <div className="col-span-1 text-center flex items-center justify-center">
                                                <div className="text-[9px] font-black uppercase text-zinc-400">Action</div>
                                            </div>
                                        </div>

                                        {/* Rows (scrollable) */}
                                        <div className="flex-1 min-h-0 overflow-visible md:overflow-y-auto space-y-3 md:space-y-0 text-sm">
                                            {rowsWithComputed.map((row, rowIndex) => (
                                                <React.Fragment key={row.id}>
                                                    {(() => {
                                                        const rowItem = items.find(it => Number(it.id) === Number(row.item_id));
                                                        const showLoose = !row.item_id || toNumber(rowItem?.packing_qty || 1) > 1;
                                                        const netRate = Number((toNumber(row.rate) * (1 - toNumber(row.discPercent) / 100)).toFixed(2));
                                                        const isHighRate = (row.last_purchase_rate ?? 0) > 0 && netRate > (row.last_purchase_rate ?? 0);
                                                        
                                                        return (
                                                            <>
                                                                {/* Mobile Card View */}
                                                                <div
                                                                    className="block md:hidden rounded-xl border bg-card dark:bg-card shadow-sm relative overflow-hidden transition-all mb-3 border-gray-200 dark:border-gray-700 hover:shadow-md"
                                                                >
                                                                    {/* Header Row: Item Name & Delete */}
                                                                    <div className="flex items-start justify-between p-3 pb-2 border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50">
                                                                        <div className="w-full pr-10">
                                                                            <button
                                                                                onClick={() => { setActiveRowId(row.id); setItemDialogOpen(true); }}
                                                                                className="flex flex-col text-left group/item w-full py-0.5"
                                                                            >
                                                                                <div className="flex items-center gap-2 mb-1">
                                                                                    <div className="h-5 w-5 rounded bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">
                                                                                        <Wallet size={12} />
                                                                                    </div>
                                                                                    <span className="text-[9px] font-black text-zinc-400 dark:text-zinc-500 tracking-[0.1em] uppercase">Product Selection</span>
                                                                                </div>
                                                                                {row.item_id ? (
                                                                                    <div className="flex items-center gap-1.5 flex-wrap">
                                                                                        <div className="text-sm font-black text-zinc-900 dark:text-zinc-100 uppercase italic flex items-center gap-1.5">
                                                                                            {rowItem?.title}
                                                                                            <ChevronDown size={14} className="text-orange-500/50" />
                                                                                        </div>
                                                                                        {isHighRate && (
                                                                                            <span className="bg-red-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded leading-none whitespace-nowrap">
                                                                                                High Rate! Last: {row.last_purchase_rate}
                                                                                            </span>
                                                                                        )}
                                                                                    </div>
                                                                                ) : (
                                                                                    <div className="text-sm font-bold text-zinc-300 italic uppercase flex items-center gap-1.5">
                                                                                        Tap to Select SKU
                                                                                        <Plus size={14} className="text-orange-500" />
                                                                                    </div>
                                                                                )}
                                                                            </button>
                                                                        </div>
                                                                        <Button
                                                                            variant="ghost"
                                                                            size="icon"
                                                                            className="absolute top-2 right-2 h-8 w-8 text-zinc-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-full transition-colors"
                                                                            onClick={() => removeRow(row.id)}
                                                                        >
                                                                            <Trash2 size={16} />
                                                                        </Button>
                                                                    </div>

                                                                    <div className="p-3 space-y-4">
                                                                        {/* Quantity Section */}
                                                                        <div className="grid grid-cols-2 gap-4">
                                                                            <div className={`bg-gray-50 dark:bg-gray-800/50 rounded-lg p-2 border border-gray-100 dark:border-gray-700 ${!showLoose ? 'col-span-2' : 'col-span-1'}`}>
                                                                                <label className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase block mb-1 text-center">Full</label>
                                                                                <div className="flex items-center justify-center gap-1">
                                                                                    <Input
                                                                                        type="number"
                                                                                        className="h-8 w-full bg-transparent border-none text-center font-bold text-lg p-0 focus-visible:ring-0 shadow-none"
                                                                                        value={row.full || ""}
                                                                                        onChange={(e) => {
                                                                                            const val = e.target.value;
                                                                                            const num = val === "" ? 0 : parseInt(val, 10) || 0;
                                                                                            updateRow(row.id, { full: num });
                                                                                        }}
                                                                                        onClick={() => row.item_id && setSelectedItemId(row.item_id)}
                                                                                    />
                                                                                    {row.bonus_full > 0 && <span className="text-[10px] font-bold text-emerald-600 bg-emerald-100 px-1 rounded">+{row.bonus_full}</span>}
                                                                                </div>
                                                                            </div>
                                                                            {showLoose && (
                                                                                <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-2 border border-gray-100 dark:border-gray-700 col-span-1">
                                                                                    <label className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase block mb-1 text-center">Pieces</label>
                                                                                    <div className="flex items-center justify-center gap-1">
                                                                                        <Input
                                                                                            type="number"
                                                                                            className="h-8 w-full bg-transparent border-none text-center font-bold text-lg p-0 focus-visible:ring-0 shadow-none"
                                                                                            value={row.pcs || ""}
                                                                                            onChange={(e) => {
                                                                                                const val = e.target.value;
                                                                                                const num = val === "" ? 0 : parseInt(val, 10) || 0;
                                                                                                updateRow(row.id, { pcs: num });
                                                                                            }}
                                                                                            onClick={() => row.item_id && setSelectedItemId(row.item_id)}
                                                                                        />
                                                                                        {row.bonus_pcs > 0 && <span className="text-[10px] font-bold text-emerald-600 bg-emerald-100 px-1 rounded">+{row.bonus_pcs}</span>}
                                                                                    </div>
                                                                                </div>
                                                                            )}
                                                                        </div>

                                                                        {/* Financials Section */}
                                                                        <div className="grid grid-cols-4 gap-2 pt-2 border-t border-dashed border-gray-200 dark:border-gray-700">
                                                                            <div className="flex flex-col">
                                                                                <label className="text-[10px] text-gray-400 dark:text-gray-500 font-medium text-center">Rate</label>
                                                                                <Input
                                                                                    type="text"
                                                                                    inputMode="decimal"
                                                                                    className={`h-7 text-xs px-1 border-gray-200 dark:border-gray-700 text-center ${isHighRate ? "text-red-600 font-bold border-red-200 bg-red-50" : ""}`}
                                                                                    value={row.rate}
                                                                                    onChange={(e) => {
                                                                                        const val = e.target.value;
                                                                                        if (val === "" || /^\d*\.?\d*$/.test(val)) {
                                                                                            updateRow(row.id, { rate: val });
                                                                                        }
                                                                                    }}
                                                                                    onBlur={() => {
                                                                                        updateRow(row.id, { rate: toNumber(row.rate) });
                                                                                    }}
                                                                                    onClick={() => row.item_id && setSelectedItemId(row.item_id)}
                                                                                />
                                                                            </div>

                                                                            <div className="flex flex-col">
                                                                                <label className="text-[10px] text-gray-400 dark:text-gray-500 font-medium text-center">Disc%</label>
                                                                                <Input
                                                                                    type="text"
                                                                                    inputMode="decimal"
                                                                                    className="h-7 text-xs px-1 border-gray-200 dark:border-gray-700 text-center"
                                                                                    value={row.discPercent}
                                                                                    onChange={(e) => {
                                                                                        const val = e.target.value;
                                                                                        if (val === "" || /^\d*\.?\d*$/.test(val)) {
                                                                                            updateRow(row.id, { discPercent: val });
                                                                                        }
                                                                                    }}
                                                                                    onBlur={() => {
                                                                                        updateRow(row.id, { discPercent: toNumber(row.discPercent) });
                                                                                    }}
                                                                                    onClick={() => row.item_id && setSelectedItemId(row.item_id)}
                                                                                />
                                                                            </div>

                                                                            <div className="flex flex-col items-end justify-end col-span-2">
                                                                                <label className="text-[10px] text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider">SubTotal</label>
                                                                                <div className="text-base font-black text-orange-600 leading-tight">
                                                                                    {row.amount.toFixed(0)}
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </div>

                                                                {/* Desktop Row View (Hidden on mobile) */}
                                                                <div
                                                                    ref={setRowRef(row.id)}
                                                                    onClick={() => {
                                                                        selectRow(row);
                                                                        if (row.item_id) setDockDismissed(false);
                                                                    }}
                                                                    className={`hidden md:grid grid-cols-12 gap-1 p-2 border-b items-center text-sm transition-colors ${
                                                                        selectedRowId === row.id
                                                                            ? "bg-orange-50/80 dark:bg-orange-950/25 border-orange-200 dark:border-orange-900/60 shadow-[inset_4px_0_0_0_#f97316]"
                                                                            : "hover:bg-zinc-50/70 dark:hover:bg-zinc-900/40"
                                                                    }`}
                                                                >
                                                                    <div className="col-span-3 h-8 flex items-center">
                                                                        {row.item_id ? (
                                                                            <button
                                                                                ref={rowIndex === 0 ? desktopFirstItemBtnRef : undefined}
                                                                                onClick={() => { setActiveRowId(row.id); setItemDialogOpen(true); }}
                                                                                className="flex flex-col text-left group/item w-full transition-all hover:translate-x-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/50"
                                                                            >
                                                                                <div className="flex items-center gap-1.5 min-w-0 w-full">
                                                                                    <span className="text-xs font-black uppercase tracking-tighter truncate dark:text-zinc-100 group-hover/item:text-orange-500 transition-colors">
                                                                                        {rowItem?.title || "Unknown Item"}
                                                                                    </span>
                                                                                    {isHighRate && (
                                                                                        <span className="shrink-0 bg-red-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded leading-none whitespace-nowrap">
                                                                                            High Rate! Last: {row.last_purchase_rate}
                                                                                        </span>
                                                                                    )}
                                                                                </div>
                                                                                <span className="text-[9px] font-mono text-zinc-400 font-bold uppercase tracking-widest leading-none">
                                                                                    ID: {row.item_id.toString().padStart(5, '0')}
                                                                                </span>
                                                                            </button>
                                                                        ) : (
                                                                            <Button
                                                                                ref={rowIndex === 0 ? desktopFirstItemBtnRef : undefined}
                                                                                variant="ghost"
                                                                                className="w-full h-8 px-2 text-[10px] font-black uppercase justify-start rounded-md border-dashed border-zinc-200 dark:border-zinc-800 hover:border-orange-50 dark:hover:bg-orange-950/20 focus-visible:ring-2 focus-visible:ring-orange-500/50 focus-visible:border-orange-500 transition-all group-hover:border-orange-200 text-zinc-400"
                                                                                onClick={() => { setActiveRowId(row.id); setItemDialogOpen(true); }}
                                                                                disabled={!accountType}
                                                                            >
                                                                                <Plus size={12} className="mr-2 text-orange-500" />
                                                                                Assign Registry SKU
                                                                            </Button>
                                                                        )}
                                                                    </div>

                                                                    <div className="col-span-1">
                                                                        <Input
                                                                            ref={setCellRef(row.id, "full")}
                                                                            className="h-8 px-1 text-center"
                                                                            value={row.full}
                                                                            onChange={(e) => updateRow(row.id, { full: toNumber(e.target.value) })}
                                                                            onFocus={() => selectRow(row)}
                                                                            onKeyDown={(e) => handleCellKeyDown(e, rowIndex, "full")}
                                                                            onClick={() => selectRow(row)}
                                                                        />
                                                                    </div>

                                                                    <div className="col-span-1">
                                                                        {showLoose && (
                                                                            <Input
                                                                                ref={setCellRef(row.id, "pcs")}
                                                                                className="h-8 px-1 text-center"
                                                                                value={row.pcs}
                                                                                onChange={(e) => updateRow(row.id, { pcs: toNumber(e.target.value) })}
                                                                                onFocus={() => selectRow(row)}
                                                                                onKeyDown={(e) => handleCellKeyDown(e, rowIndex, "pcs")}
                                                                                onClick={() => selectRow(row)}
                                                                            />
                                                                        )}
                                                                    </div>

                                                                    <div className="col-span-1">
                                                                        <Input
                                                                            ref={setCellRef(row.id, "bonus_full")}
                                                                            className="h-8 px-1 text-center border-orange-200 bg-orange-50/10"
                                                                            value={row.bonus_full}
                                                                            onChange={(e) => updateRow(row.id, { bonus_full: toNumber(e.target.value) })}
                                                                            onFocus={() => selectRow(row)}
                                                                            onKeyDown={(e) => handleCellKeyDown(e, rowIndex, "bonus_full")}
                                                                            onClick={() => selectRow(row)}
                                                                            placeholder="B.Full"
                                                                        />
                                                                    </div>

                                                                    <div className="col-span-1">
                                                                        {showLoose && (
                                                                            <Input
                                                                                ref={setCellRef(row.id, "bonus_pcs")}
                                                                                className="h-8 px-1 text-center border-orange-200 bg-orange-50/10"
                                                                                value={row.bonus_pcs}
                                                                                onChange={(e) => updateRow(row.id, { bonus_pcs: toNumber(e.target.value) })}
                                                                                onFocus={() => selectRow(row)}
                                                                                onKeyDown={(e) => handleCellKeyDown(e, rowIndex, "bonus_pcs")}
                                                                                onClick={() => selectRow(row)}
                                                                                placeholder="B.Pcs"
                                                                            />
                                                                        )}
                                                                    </div>
                                                                    <div className="col-span-1 relative">
                                                                        <Input
                                                                            ref={setCellRef(row.id, "rate")}
                                                                            type="text"
                                                                            inputMode="decimal"
                                                                            className="h-8 px-1 text-center"
                                                                            value={row.rate}
                                                                            onChange={(e) => {
                                                                                const val = e.target.value;
                                                                                if (val === "" || /^\d*\.?\d*$/.test(val)) {
                                                                                    updateRow(row.id, { rate: val });
                                                                                }
                                                                            }}
                                                                            onBlur={() => {
                                                                                updateRow(row.id, { rate: toNumber(row.rate) });
                                                                            }}
                                                                            onFocus={() => selectRow(row)}
                                                                            onKeyDown={(e) => handleCellKeyDown(e, rowIndex, "rate")}
                                                                            onClick={() => selectRow(row)}
                                                                        />
                                                                    </div>

                                                                    <div className="col-span-1">
                                                                        <Input
                                                                            ref={setCellRef(row.id, "disc")}
                                                                            type="text"
                                                                            inputMode="decimal"
                                                                            className="h-8 px-1 text-center"
                                                                            value={row.discPercent}
                                                                            onChange={(e) => {
                                                                                const val = e.target.value;
                                                                                if (val === "" || /^\d*\.?\d*$/.test(val)) {
                                                                                    updateRow(row.id, { discPercent: val });
                                                                                }
                                                                            }}
                                                                            onBlur={() => {
                                                                                updateRow(row.id, { discPercent: toNumber(row.discPercent) });
                                                                            }}
                                                                            onFocus={() => selectRow(row)}
                                                                            onKeyDown={(e) => handleCellKeyDown(e, rowIndex, "disc")}
                                                                            onClick={() => selectRow(row)}
                                                                        />
                                                                    </div>

                                                                    <div className="col-span-1 relative">
                                                                        <Input
                                                                            className={`h-8 px-1 text-center ${isHighRate ? "border-red-500 bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-400 font-bold" : "bg-secondary/20"}`}
                                                                            value={formatAmount(toNumber(row.rate) * (1 - toNumber(row.discPercent) / 100))}
                                                                            readOnly
                                                                            onClick={() => row.item_id && handleProductFocus(row.item_id)}
                                                                        />
                                                                        {isHighRate && (
                                                                            <div
                                                                                className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-50 bg-red-600 text-white text-xs px-2 py-1 rounded shadow-lg whitespace-nowrap ${
                                                                                    rowIndex === 0 ? "top-full mt-1.5" : "bottom-full mb-1.5"
                                                                                }`}
                                                                            >
                                                                                High Rate! Last: {row.last_purchase_rate}
                                                                                <div
                                                                                    className={`absolute left-1/2 -translate-x-1/2 border-4 border-transparent ${
                                                                                        rowIndex === 0 ? "bottom-full border-b-red-600" : "top-full border-t-red-600"
                                                                                    }`}
                                                                                ></div>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                    <div className="col-span-1">
                                                                        <Input
                                                                            className="h-8 px-1 text-right font-bold text-orange-600 bg-orange-50/10"
                                                                            value={formatAmount((row.amount - (row.amount * toNumber(row.discPercent) / 100)) || 0)}
                                                                            readOnly
                                                                            onClick={() => row.item_id && handleProductFocus(row.item_id)}
                                                                        />
                                                                    </div>

                                                                    <div className="col-span-1 text-center flex items-center justify-center">
                                                                        <Button
                                                                            variant="ghost"
                                                                            size="icon"
                                                                            className="h-8 w-8 p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-full transition-colors"
                                                                            onClick={() => removeRow(row.id)}
                                                                        >
                                                                            <Trash2 size={14} />
                                                                        </Button>
                                                                    </div>
                                                                </div>
                                                            </>
                                                        );
                                                    })()}
                                                </React.Fragment>
                                            ))}
                                        </div>

                                        {/* Bottom Slide-Up Purchase Item Intelligence Dock */}
                                        <PurchaseItemIntelligenceDock
                                            item={activeDockItem as any}
                                            open={!dockDismissed && activeDockItem !== null}
                                            onApplyRate={(rate) => {
                                                if (activeDockRow) {
                                                    updateRow(activeDockRow.id, { rate });
                                                }
                                            }}
                                            onClose={() => setDockDismissed(true)}
                                        />

                                        {/* Footer summary for table (quick totals) - Realigned as per Pro layout */}
                                        <div className="flex items-center justify-between bg-zinc-50 dark:bg-zinc-900/30 p-2 border-t border-zinc-200 dark:border-zinc-800">
                                            {/* Action Buttons: Moved from Header to Bottom Left */}
                                            <div className="flex items-center gap-3">
                                                <div className="flex bg-white dark:bg-zinc-950 p-1 rounded-lg shadow-sm border border-zinc-200 dark:border-zinc-800">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={addRow}
                                                        className="h-8 px-3 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 font-bold uppercase tracking-[0.15em] text-[10px] gap-2 transition-all active:scale-95"
                                                    >
                                                        <Plus size={14} className="stroke-[3]" /> Select Product
                                                    </Button>
                                                    <div className="w-px h-4 bg-zinc-200 dark:bg-zinc-800 self-center mx-1" />
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={loadAllItems}
                                                        className="h-8 px-3 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 font-bold uppercase tracking-widest text-[10px] gap-2 transition-all active:scale-95"
                                                    >
                                                        <PackageSearch size={14} /> Load All
                                                    </Button>
                                                    <div className="w-px h-4 bg-zinc-200 dark:bg-zinc-800 self-center mx-1" />
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={resetRows}
                                                        className="h-8 px-3 text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-950/40 font-bold uppercase tracking-widest text-[10px] gap-2 transition-all active:scale-95"
                                                    >
                                                        <RotateCcw size={14} /> Reset
                                                    </Button>
                                                </div>

                                                <div className="hidden sm:flex px-3 py-1 bg-zinc-100 dark:bg-zinc-800 rounded-full border border-zinc-200 dark:border-zinc-700 text-[10px] font-black uppercase text-zinc-500 tracking-tighter shadow-inner">
                                                    Rows: <span className="ml-1 text-zinc-900 dark:text-zinc-100">{rowsWithComputed.length}</span>
                                                </div>
                                            </div>

                                            {/* Financial Summary: Moved to Bottom Right */}
                                            <div className="flex items-center gap-8 pr-4">
                                                <div className="hidden xs:flex flex-col items-end">
                                                    <span className="text-[9px] font-black uppercase text-zinc-400 tracking-widest leading-none mb-1">Total Amount</span>
                                                    <div className="flex items-baseline gap-1">
                                                        <span className="text-[10px] font-bold text-zinc-400">Rs</span>
                                                        <span className="text-lg font-black text-zinc-800 dark:text-zinc-100 leading-none">
                                                            {totals.gross.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="flex flex-col items-end border-l border-orange-300 dark:border-orange-800 pl-8">
                                                    <span className="text-[9px] font-black uppercase text-orange-500 tracking-widest leading-none mb-1">Total of this Bill</span>
                                                    <div className="flex items-baseline gap-1">
                                                        <span className="text-[10px] font-bold text-orange-400">Rs</span>
                                                        <span className="text-lg font-black text-orange-600 dark:text-orange-400 leading-none">
                                                            {(totals.gross - totals.discTotal).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </Card>
                        </div>
                        {/* Right Sidebar: Quick Summary & Financials (Sales-Style) */}
                        <div className={cn(
                            "hidden lg:flex transition-all duration-500 ease-in-out relative flex-col min-w-0",
                            showRightSidebar ? "w-full lg:w-72 xl:w-80 opacity-100" : "w-0 lg:w-0 opacity-0 pointer-events-none"
                        )}>
                            {/* Floating Collapse Toggle Button on Left Edge */}
                            <div className="hidden lg:flex absolute top-1/2 -left-4 -translate-y-1/2 z-50 group">
                                <button
                                    type="button"
                                    onClick={() => setShowRightSidebar(!showRightSidebar)}
                                    className="w-8 h-12 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg flex items-center justify-center shadow-lg group-hover:bg-orange-50 dark:group-hover:bg-zinc-800 transition-all text-orange-500 cursor-pointer"
                                >
                                    {showRightSidebar ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
                                </button>
                            </div>

                            <Card className="bg-white dark:bg-zinc-950 flex flex-col border border-zinc-200 dark:border-zinc-800 shadow-xl shadow-zinc-200/20 dark:shadow-none h-full min-h-0 overflow-hidden p-0 gap-0">
                                <div className="overflow-y-auto flex-1 min-h-0 custom-scrollbar p-4 flex flex-col gap-3.5">
                                    {/* Header Section */}
                                    <div className="flex flex-col gap-1 pb-2.5 border-b border-zinc-100 dark:border-zinc-800">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Net Payable</span>
                                            <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 text-[9px] font-black uppercase tracking-widest">
                                                READY
                                            </span>
                                        </div>
                                        <div className="text-2xl font-black tracking-tighter text-zinc-800 dark:text-zinc-100 italic">
                                            <span className="text-sm font-normal mr-1 tracking-normal">Rs</span>
                                            {formatAmount(totals.netPayable)}
                                        </div>
                                    </div>

                                    {/* Courier Service */}
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-black uppercase tracking-wider text-zinc-500 block">Courier Service</label>
                                        <Input
                                            placeholder="0.00"
                                            value={courier || ""}
                                            onChange={(e) => setCourier(toNumber(e.target.value))}
                                            className="h-9 text-sm font-black bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 focus:border-orange-500 transition-all font-mono"
                                        />
                                    </div>

                                    {/* Advance / Previous Balance */}
                                    {advanceAvailable < 0 ? (
                                        <div className="space-y-2 bg-emerald-500/5 p-3 rounded-lg border border-emerald-500/15">
                                            <div className="flex items-center justify-between">
                                                <span className="text-[10px] font-black uppercase text-emerald-600 dark:text-emerald-400 tracking-widest flex items-center gap-1.5">
                                                    <TrendingDown size={12} /> Available Advance
                                                </span>
                                                <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 font-mono">
                                                    Rs {formatAmount(applicableAdvance > 0 ? applicableAdvance : Math.abs(advanceAvailable))}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <Checkbox
                                                        id="use-advance-desktop"
                                                        checked={useAdvance}
                                                        onCheckedChange={(v) => setUseAdvance(!!v)}
                                                        className="w-4 h-4 border-emerald-500/50 data-[state=checked]:bg-emerald-600"
                                                    />
                                                    <label htmlFor="use-advance-desktop" className="text-[10px] font-bold text-zinc-600 dark:text-zinc-400 cursor-pointer">
                                                        Apply to this bill
                                                    </label>
                                                </div>
                                                <span className="text-xs font-black text-emerald-600 font-mono">
                                                    -Rs {formatAmount(totals.appliedAdvance)}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between pt-1 border-t border-emerald-500/10 text-[10px]">
                                                <span className="font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Remaining Advance</span>
                                                <span className="font-black text-emerald-600 dark:text-emerald-400 font-mono">
                                                    Rs {formatAmount(totals.remainingAdvance)}
                                                </span>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="flex justify-between items-center bg-zinc-50 dark:bg-zinc-900/50 px-2.5 py-2 rounded-lg border border-zinc-100 dark:border-zinc-800">
                                            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Previous Balance</span>
                                            <span className={`text-sm font-black font-mono ${totals.previousBalance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                                                Rs {formatAmount(totals.previousBalance)}
                                            </span>
                                        </div>
                                    )}

                                    {/* Gross / Disc quick lines */}
                                    <div className="space-y-1 pt-1 border-t border-zinc-100 dark:border-zinc-800 text-[11px] font-bold">
                                        <div className="flex items-center justify-between">
                                            <span className="text-zinc-400 uppercase text-[9px] font-black tracking-wider">Gross Total</span>
                                            <span className="font-mono text-zinc-700 dark:text-zinc-300">Rs {formatAmount(totals.gross)}</span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-rose-500 uppercase text-[9px] font-black tracking-wider">Disc Amount</span>
                                            <span className="font-mono text-rose-600">-Rs {formatAmount(totals.discTotal)}</span>
                                        </div>
                                    </div>

                                    {/* Extra Discount */}
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-black uppercase tracking-wider text-zinc-500 block">Extra Discount</label>
                                        <Input
                                            type="number"
                                            value={extraDiscount || ""}
                                            onChange={(e) => setExtraDiscount(toNumber(e.target.value))}
                                            className="h-9 font-black font-mono text-rose-600 bg-rose-50/40 border-rose-200/70 focus:border-rose-400 dark:bg-rose-950/10 dark:border-rose-900/30"
                                            placeholder="0.00"
                                        />
                                    </div>

                                    {/* Final Net Settlement */}
                                    <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800">
                                        <div className="flex items-center justify-between mb-0.5">
                                            <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500">Final Net Settlement</span>
                                            {totals.netSettlement === 0 && totals.appliedAdvance > 0 && (
                                                <span className="bg-emerald-500/15 text-emerald-600 px-1.5 py-0.5 rounded text-[8px] font-black uppercase">AUTO-SETTLED</span>
                                            )}
                                        </div>
                                        <div className={cn(
                                            "text-3xl font-black tracking-tight italic",
                                            totals.netSettlement === 0 && totals.appliedAdvance > 0
                                                ? "text-emerald-600 dark:text-emerald-400"
                                                : "text-orange-600 dark:text-orange-500"
                                        )}>
                                            {formatAmount(totals.netSettlement)}
                                        </div>
                                    </div>

                                    {/* Pay From Here Toggle */}
                                    <div className="flex flex-col gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                                        <div
                                            className="flex items-center justify-between p-2.5 bg-zinc-50 dark:bg-zinc-900/50 rounded-xl border border-zinc-200/80 dark:border-zinc-800 hover:border-orange-300 transition-colors cursor-pointer"
                                            onClick={() => {
                                                const next = !isPayNow;
                                                setIsPayNow(next);
                                                if (next) {
                                                    if (paymentSplits.length === 0) {
                                                        addPaymentSplit();
                                                    }
                                                    setShowPaymentDialog(true);
                                                }
                                            }}
                                        >
                                            <div className="flex items-center gap-2.5">
                                                <div className={`h-4 w-4 rounded-full border-2 flex items-center justify-center transition-all ${isPayNow ? 'border-orange-500 bg-orange-500 text-white' : 'border-zinc-300'}`}>
                                                    {isPayNow && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                                                </div>
                                                <span className="text-[11px] font-black uppercase text-zinc-600 dark:text-zinc-300 flex items-center gap-1.5">
                                                    <span>Pay From Here</span>
                                                    <kbd className="px-1 py-0.2 text-[8px] font-mono bg-zinc-200/60 dark:bg-zinc-700/60 rounded">F4</kbd>
                                                </span>
                                            </div>
                                            <Wallet className={`w-4 h-4 transition-colors ${isPayNow ? 'text-orange-500' : 'text-zinc-400'}`} />
                                        </div>

                                        {isPayNow && (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => setShowPaymentDialog(true)}
                                                className="h-8 w-full text-[10px] font-black uppercase tracking-wider text-orange-600 hover:text-orange-700 bg-orange-50/50 border-orange-200 dark:bg-orange-500/10 dark:border-orange-500/20"
                                            >
                                                Edit Payment Details
                                            </Button>
                                        )}
                                    </div>

                                    {/* Firm & Message Line */}
                                    <div className="space-y-2 pt-1">
                                        <Select value={selectedFirmId} onValueChange={setSelectedFirmId}>
                                            <SelectTrigger className="w-full h-8.5 bg-zinc-50 dark:bg-zinc-900/50 border-zinc-200 dark:border-zinc-800 text-xs font-bold">
                                                <SelectValue placeholder="Select Firm" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {firms?.map((f) => (
                                                    <SelectItem key={f.id} value={f.id.toString()} className="text-xs font-bold">
                                                        {f.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>

                                        <Select value={selectedMessageId} onValueChange={setSelectedMessageId}>
                                            <SelectTrigger className="w-full h-8.5 bg-zinc-50 dark:bg-zinc-900/50 border-zinc-200 dark:border-zinc-800 text-xs font-bold">
                                                <SelectValue placeholder="No Message Line" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="0" className="text-xs font-bold">No Message Line</SelectItem>
                                                {messageLines?.map((msg) => (
                                                    <SelectItem key={msg.id} value={msg.id.toString()} className="text-xs font-bold">
                                                        {msg.messageline}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                                {/* Pinned Bottom Action Button */}
                                <div className="p-3 border-t border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-950 shrink-0">
                                    <Button
                                        onClick={handleSave}
                                        disabled={isSubmitting}
                                        className="w-full h-11 bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-black uppercase tracking-widest text-xs shadow-lg shadow-orange-500/20 active:scale-[0.98] transition-all rounded-xl gap-2 disabled:opacity-50"
                                    >
                                        {isSubmitting ? (
                                            <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        ) : (
                                            <Save size={16} className="stroke-[2.5]" />
                                        )}
                                        <span>{isSubmitting ? "Saving..." : "Update Invoice"}</span>
                                        <kbd className="px-1 py-0.2 text-[8px] font-mono bg-white/20 rounded border border-white/30">F9</kbd>
                                    </Button>
                                </div>
                            </Card>
                        </div>
                    </div>

                    {/* Collapsed-Sidebar Sticky Footer Bar (Visible when Right Sidebar is hidden on desktop/tablet) */}
                    {!showRightSidebar && (
                    <div className="hidden md:flex fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-[#0a0a0a]/95 backdrop-blur-md border-t border-border p-2.5 px-6 z-40 items-center justify-between shadow-[0_-10px_40px_rgba(0,0,0,0.1)] transition-all duration-300">
                        <div className="flex gap-6 items-center flex-wrap">
                            {/* 1. Previous Balance / Advance */}
                            <div className="flex flex-col">
                                <span className="text-[9px] font-black uppercase tracking-widest leading-none mb-1 text-zinc-400">
                                    {advanceAvailable < 0 ? "Advance" : "Prev Balance"}
                                </span>
                                <div className={cn(
                                    "text-sm font-bold font-mono leading-none",
                                    totals.previousBalance > 0 ? "text-rose-600 dark:text-rose-400" : advanceAvailable < 0 ? "text-emerald-600 dark:text-emerald-400" : "text-zinc-700 dark:text-zinc-300"
                                )}>
                                    Rs {(advanceAvailable < 0 ? Math.abs(advanceAvailable) : totals.previousBalance).toLocaleString()}
                                </div>
                            </div>

                            {/* Advance checkbox toggle if applicable */}
                            {advanceAvailable < 0 && (
                                <div className="flex items-center gap-1.5 bg-emerald-500/10 px-2 py-1 rounded-md border border-emerald-500/20">
                                    <Checkbox 
                                        id="use-advance-sticky" 
                                        checked={useAdvance} 
                                        onCheckedChange={(v) => setUseAdvance(!!v)}
                                        className="w-3.5 h-3.5 border-emerald-500/50 data-[state=checked]:bg-emerald-600"
                                    />
                                    <label htmlFor="use-advance-sticky" className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 cursor-pointer whitespace-nowrap">
                                        Apply (-Rs {totals.appliedAdvance.toLocaleString()})
                                    </label>
                                </div>
                            )}

                            <div className="h-7 w-[1px] bg-zinc-200 dark:bg-zinc-800 shrink-0" />

                            {/* 2. Net Payable */}
                            <div className="flex flex-col">
                                <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest leading-none mb-1">Net Payable</span>
                                <div className="text-sm font-bold text-foreground font-mono leading-none">Rs {totals.netPayable.toLocaleString()}</div>
                            </div>

                            <div className="h-7 w-[1px] bg-zinc-200 dark:bg-zinc-800 shrink-0" />

                            {/* 3. Final Net Payable / Net Settlement */}
                            <div className="flex flex-col">
                                <span className="text-[9px] font-black text-orange-500 uppercase tracking-widest leading-none mb-1">Final Net Payable</span>
                                <div className="text-2xl font-black text-orange-600 dark:text-orange-400 italic tracking-tight leading-none">
                                    <span className="text-xs font-bold mr-0.5 not-italic">Rs</span>
                                    {totals.finalNetPayable.toLocaleString()}
                                </div>
                            </div>

                            <div className="h-7 w-[1px] bg-zinc-200 dark:bg-zinc-800 shrink-0" />

                            {/* Courier Input */}
                            <div className="flex flex-col w-28">
                                <span className="text-[9px] font-black text-blue-600 dark:text-blue-400 uppercase tracking-widest mb-1 leading-none">Courier</span>
                                <Input
                                    className="h-8 bg-zinc-50 dark:bg-zinc-900 border-orange-200/50 focus:border-orange-500 font-bold text-sm"
                                    value={courier}
                                    onChange={(e) => setCourier(toNumber(e.target.value))}
                                />
                            </div>

                            {/* Extra Discount Input */}
                            <div className="flex flex-col w-28">
                                <span className="text-[9px] font-black text-red-600 dark:text-red-400 uppercase tracking-widest mb-1 leading-none">Extra Disc</span>
                                <Input
                                    className="h-8 bg-zinc-50 dark:bg-zinc-900 border-orange-200/50 focus:border-orange-500 font-bold text-sm"
                                    value={extraDiscount}
                                    onChange={(e) => setExtraDiscount(toNumber(e.target.value))}
                                />
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            {/* Instant Checkout / Pay Now Button */}
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    const next = !isPayNow;
                                    setIsPayNow(next);
                                    if (next) {
                                        if (paymentSplits.length === 0) {
                                            addPaymentSplit();
                                        }
                                        setShowPaymentDialog(true);
                                    }
                                }}
                                className={cn(
                                    "h-10 px-4 text-xs font-bold gap-2 transition-all rounded-xl",
                                    isPayNow ? "bg-orange-500 text-white border-orange-500 shadow-md" : "text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-orange-500"
                                )}
                            >
                                <Wallet size={16} />
                                <span className="hidden sm:inline">{isPayNow ? "Checkout ON" : "Checkout"}</span>
                            </Button>

                            <Button 
                                onClick={handleSave} 
                                disabled={isSubmitting}
                                className="bg-orange-600 hover:bg-orange-700 text-white font-black uppercase tracking-widest h-10 px-8 shadow-lg shadow-orange-500/20 active:scale-95 transition-all rounded-xl gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isSubmitting ? (
                                    <>
                                        <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        <span>Saving...</span>
                                    </>
                                ) : (
                                    <>
                                        <Save size={18} />
                                        <span>Update Invoice</span>
                                    </>
                                )}
                            </Button>

                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setShowRightSidebar(true)}
                                className="h-9 w-9 p-0 text-orange-500 hover:bg-orange-50 dark:hover:bg-zinc-800 rounded-lg shrink-0"
                                title="Expand Full Right Panel"
                            >
                                <ChevronLeft size={18} />
                            </Button>
                        </div>
                    </div>
                    )}

                    {/* Mobile Sticky Footer */}
                    <div className={`md:hidden fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-gray-900/95 backdrop-blur-md border-t border-gray-200/60 dark:border-gray-700/60 p-4 z-50 shadow-[0_-8px_30px_rgb(0,0,0,0.12)] transition-transform duration-300 ${showStickyFooter ? 'translate-y-0' : 'translate-y-full'}`}>
                        <div className="flex items-center justify-between gap-4 mb-3">
                            <div className="flex flex-col">
                                <div className="text-[10px] text-gray-500 dark:text-gray-400 uppercase font-bold tracking-wider mb-0.5">Net Total</div>
                                <div className="text-2xl font-black text-orange-600 dark:text-orange-400 leading-none">
                                    <span className="text-sm font-semibold mr-1">Rs</span>
                                    {Math.round(totals.net).toFixed(2)}
                                </div>
                            </div>
                            <Button 
                                onClick={handleSave} 
                                disabled={isSubmitting}
                                className="h-10 px-6 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600 text-white shadow-lg shadow-emerald-200/50 dark:shadow-emerald-900/50 rounded-xl font-bold transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isSubmitting ? (
                                    <>
                                        <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                                        <span>Saving...</span>
                                    </>
                                ) : (
                                    <>
                                        <Save className="mr-2" size={18} /> 
                                        <span>Save Invoice</span>
                                    </>
                                )}
                            </Button>
                        </div>

                        {/* Mini Details */}
                        <div className="grid grid-cols-2 gap-2 pt-3 border-t border-gray-100 dark:border-gray-700">
                            <div className="flex flex-col items-center">
                                <span className="text-[9px] uppercase text-gray-400 dark:text-gray-500 font-bold">Gross</span>
                                <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">{totals.gross.toFixed(0)}</span>
                            </div>
                            <div className="flex flex-col items-center border-l border-gray-100 dark:border-gray-800">
                                <span className="text-[9px] uppercase text-gray-400 dark:text-gray-500 font-bold">Disc</span>
                                <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">{totals.discTotal.toFixed(0)}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Item Selection Dialog */}
                <ItemSelectionDialog
                    open={itemDialogOpen}
                    onOpenChange={setItemDialogOpen}
                    itemSearch={itemSearch}
                    setItemSearch={setItemSearch}
                    filteredItems={filteredItems}
                    rows={rows}
                    removeRow={removeRow}
                    addRow={addRow}
                    handleSelectItem={handleSelectItem}
                    setRows={setRows}
                />

                {/* Price Update Confirmation Dialog */}
                <PriceUpdateDialog
                    open={showPriceDialog}
                    onOpenChange={setShowPriceDialog}
                    priceUpdates={priceUpdates}
                    submitPurchase={handlePostPriceUpdate}
                    isSubmitting={isSubmitting}
                />

                {/* Smart Supplier Selection Dialog (F1) */}
                <SmartAccountDialog
                    open={accountDialogOpen}
                    onOpenChange={setAccountDialogOpen}
                    context="purchase"
                    selectedAccountId={accountType?.value || null}
                    onSelect={(acc) => handleSelectSupplier(acc)}
                    onAfterSelect={() => {
                        if (rowsWithComputed.some((r) => r.item_id !== null)) {
                            setTimeout(() => focusRowAtIndex(0, "full"), 40);
                        } else {
                            scheduleVisibleFocus([desktopFirstItemBtnRef]);
                        }
                    }}
                    f1Disabled={itemDialogOpen || showPaymentDialog || showPriceDialog || showSuccessDialog}
                />

                {/* Purchase Payment Dialog */}
                <PurchasePaymentDialog
                    open={showPaymentDialog}
                    onOpenChange={setShowPaymentDialog}
                    totals={totals}
                    splits={paymentSplits}
                    paymentAccounts={paymentAccounts}
                    addSplitRow={addPaymentSplit}
                    removeSplitRow={removePaymentSplit}
                    updateSplitRow={updatePaymentSplit}
                    onCommit={() => {
                        setShowPaymentDialog(false);
                        if (!priceUpdateConfirmed) {
                            const updates = detectPriceUpdates();
                            if (updates.length > 0) {
                                setPriceUpdates(updates);
                                setCommitAfterPriceDialog(true);
                                setShowPriceDialog(true);
                                return;
                            }
                        }
                        submitPurchase(updatePricesAfterPayment);
                    }}
                    invoiceNo={invoiceNo}
                    supplierName={selectedAccountInfo?.title || accountType?.label || "N/A"}
                    previousBalance={supplierBalance}
                    customerCheques={customerCheques}
                    availableCheques={availableCheques}
                    extraDiscount={extraDiscount}
                    isSubmitting={isSubmitting}
                />

                {/* Success Summary Dialog */}
                <SuccessSummaryDialog
                    open={showSuccessDialog}
                    onOpenChange={setShowSuccessDialog}
                    supplierName={successData?.supplierName}
                    totalItems={successData?.totalItems}
                    totalFull={successData?.totalFull}
                    totalPcs={successData?.totalPcs}
                    gross={successData?.gross}
                    discount={successData?.discount}
                    net={successData?.net}
                    purchaseId={successData?.purchaseId}
                    mode="edit"
                    onReturn={() => router.get('/purchase')}
                />
            </SidebarInset >
        </SidebarProvider >
    );
}
