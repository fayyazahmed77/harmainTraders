import React, { useState, useMemo, useCallback, useEffect } from "react";
import { Head, router, Link } from "@inertiajs/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { BreadcrumbItem } from "@/types";
import {
    Trash2,
    Plus,
    Calendar as CalendarIcon,
    Save,
    AlertTriangle,
    Hash,
    Clock,
    MessageCircle,
    Printer,
    ArrowLeft,
    ChevronDown,
    ChevronUp,
    ChevronLeft,
    ChevronRight,
    FileText,
    ListRestart,
    User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatAmount } from "@/lib/format-utils";
import { useInvoiceRowNavigation } from "@/hooks/useInvoiceRowNavigation";
import { ItemRegistryDialog } from "../sales/components/ItemRegistryDialog";
import { ItemIntelligenceDock, DockItem } from "../sales/components/ItemIntelligenceDock";

const breadcrumbs: BreadcrumbItem[] = [
    { title: "Daily", href: "/sales" },
    { title: "Online Orders", href: "/online-orders" },
    { title: "Edit Order", href: "" },
];

const CARD_BASE = "bg-white dark:bg-card border border-zinc-200 dark:border-zinc-800 shadow-sm";
const ACCENT_GRADIENT = "bg-gradient-to-br from-orange-400 via-orange-500 to-orange-600";
const PREMIUM_ROUNDING_MD = "rounded-md";

const toNumber = (v: any) => {
    const n = Number(v);
    return Number.isNaN(n) ? 0 : n;
};

const TechLabel = ({
    children,
    icon: Icon,
    label,
    className = "space-y-1.5 flex-1 min-w-0",
}: {
    children: React.ReactNode;
    icon?: any;
    label: string;
    className?: string;
}) => (
    <div className={className}>
        <div className="flex items-center gap-1.5 px-1">
            {Icon && <Icon size={11} className="text-orange-500 shrink-0" />}
            <span className="text-[10px] font-black uppercase text-zinc-700 dark:text-zinc-300 tracking-wider truncate">
                {label}
            </span>
        </div>
        {children}
    </div>
);

interface OrderItemRow {
    id: number;
    product_id: number;
    item_name: string;
    item_code: string;
    packing: number;        // packing size per carton
    qty_carton: number;     // Full
    qty_pcs: number;        // Pcs
    bonus_full: number;     // B.Full
    bonus_pcs: number;      // B.Pcs
    rate: number;
    disc_percent: number;
    available_stock_pcs: number;
}

interface Props {
    order: any;
    stockBalances: Record<number, any>;
    whatsappLink?: string | null;
    items?: any[];
}

export default function OnlineOrderEdit({ order, stockBalances, whatsappLink, items = [] }: Props) {
    // Top bar fields
    const [orderDate] = useState<string>(
        order.submitted_at ? order.submitted_at.split("T")[0] : new Date().toISOString().split("T")[0]
    );
    const [orderTime] = useState<string>(
        order.submitted_at
            ? new Date(order.submitted_at).toLocaleTimeString("en-PK", { hour12: false })
            : "12:00:00"
    );

    // Initial items mapping
    const initialRows: OrderItemRow[] = useMemo(() => {
        return (order.items || []).map((it: any, index: number) => {
            const product = it.item || it.product;
            const packing = Math.max(
                1,
                Number(it.packing_qty_snapshot || product?.packing_size || product?.packing || product?.packing_qty || 1)
            );
            const totalPcs = Number(it.total_pcs ?? it.quantity ?? 0);
            const qtyCarton =
                it.qty_carton !== undefined && it.qty_carton !== null
                    ? Number(it.qty_carton)
                    : Math.floor(totalPcs / packing);
            const qtyPcs =
                it.qty_pcs !== undefined && it.qty_pcs !== null
                    ? Number(it.qty_pcs)
                    : totalPcs % packing;
            const rate = Number(it.price_piece ?? it.unit_price ?? product?.trade_price ?? 0);

            const liveStockObj = stockBalances[it.product_id] ?? null;
            const liveStock = liveStockObj
                ? Number(liveStockObj.balance_pcs || 0)
                : (it.available_stock_pcs || 0);

            return {
                id: Number(it.id) || index + 1,
                product_id: Number(it.product_id),
                item_name: it.item_name_snapshot || it.item_name || product?.title || "Item",
                item_code: it.item_code_snapshot || product?.code || "",
                packing: packing,
                qty_carton: qtyCarton,
                qty_pcs: qtyPcs,
                bonus_full: Number(it.bonus_qty_carton || it.bonus_full || 0),
                bonus_pcs: Number(it.bonus_qty_pcs || it.bonus_pcs || 0),
                rate: rate,
                disc_percent: 0,
                available_stock_pcs: liveStock,
            };
        });
    }, [order, stockBalances]);

    const [rows, setRows] = useState<OrderItemRow[]>(initialRows);
    const [courier, setCourier] = useState<number>(Number(order.delivery_charges || 0));
    const [extraDiscount, setExtraDiscount] = useState<number>(Number(order.discount_amount || 0));
    const [internalNotes, setInternalNotes] = useState<string>(order.internal_notes || "");
    const [isSaving, setIsSaving] = useState(false);

    // UI-only states (matching Sales Edit workspace: Right panel closed by default)
    const [itemDialogOpen, setItemDialogOpen] = useState(false);
    const [showMobileDetails, setShowMobileDetails] = useState(false);
    const [showRightSidebar, setShowRightSidebar] = useState<boolean>(false);
    const [dockDismissed, setDockDismissed] = useState(false);

    // Keyboard shortcut F2 to open Item Registry Dialog (same as Sales)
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

    // Linked account metadata (read-only display, no hardcoded fakes)
    const linkedAccount = order.customer_user?.account ?? null;
    const accountCodeDisplay = order.account_id || order.customer_user?.account_id || "ONLINE";
    const creditDaysDisplay =
        linkedAccount?.aging_days !== undefined && linkedAccount?.aging_days !== null
            ? String(linkedAccount.aging_days)
            : "—";
    const creditLimitDisplay =
        linkedAccount?.credit_limit !== undefined && linkedAccount?.credit_limit !== null && Number(linkedAccount.credit_limit) > 0
            ? formatAmount(linkedAccount.credit_limit)
            : "—";
    const customerCategory =
        linkedAccount?.item_category !== undefined && linkedAccount?.item_category !== null
            ? String(linkedAccount.item_category)
            : null;

    // Fast lookup map for ItemIntelligenceDock
    const itemsById = useMemo(() => {
        const map = new Map<number, DockItem>();
        for (const it of items) {
            if (it && it.id != null) {
                map.set(Number(it.id), it as DockItem);
            }
        }
        return map;
    }, [items]);

    // ─── Row Update Handlers ────────────────────────────────────────────────────

    const updateRow = useCallback((index: number, updates: Partial<OrderItemRow>) => {
        setRows((prev) => {
            const updated = [...prev];
            updated[index] = { ...updated[index], ...updates };
            return updated;
        });
    }, []);

    const removeRow = useCallback(
        (index: number) => {
            if (rows.length <= 1) {
                alert("Order must contain at least 1 item. You cannot delete all items.");
                return;
            }
            setRows((prev) => prev.filter((_, i) => i !== index));
        },
        [rows.length]
    );

    // ItemRegistryDialog → onAddUpdate callback
    const handleItemRegistryAdd = useCallback(
        (
            item: any,
            data: { full: number; pcs: number; bonus_full: number; bonus_pcs: number; rate: number; discPercent: number },
            options?: { mode: "add" | "edit"; targetRowId?: number | null }
        ) => {
            const packing = Math.max(1, Number(item.packing_qty || item.packing_full || 1));

            if (options?.mode === "edit" && options.targetRowId != null) {
                setRows((prev) =>
                    prev.map((r) =>
                        r.id === options.targetRowId
                            ? {
                                  ...r,
                                  qty_carton: data.full,
                                  qty_pcs: data.pcs,
                                  bonus_full: data.bonus_full,
                                  bonus_pcs: data.bonus_pcs,
                                  packing: packing,
                                  rate: data.rate,
                                  disc_percent: data.discPercent,
                              }
                            : r
                    )
                );
                setItemDialogOpen(false);
                return;
            }

            setRows((prev) => {
                const existingIdx = prev.findIndex((r) => r.product_id === item.id);
                if (existingIdx >= 0) {
                    const updated = [...prev];
                    const existing = { ...updated[existingIdx] };
                    existing.qty_carton += data.full;
                    existing.qty_pcs += data.pcs;
                    existing.bonus_full += data.bonus_full;
                    existing.bonus_pcs += data.bonus_pcs;
                    updated[existingIdx] = existing;
                    setDockDismissed(false);
                    return updated;
                }

                const newId = Date.now() + Math.floor(Math.random() * 1000);
                const newRow: OrderItemRow = {
                    id: newId,
                    product_id: Number(item.id),
                    item_name: item.title,
                    item_code: item.code || "",
                    packing: packing,
                    qty_carton: data.full,
                    qty_pcs: data.pcs,
                    bonus_full: data.bonus_full,
                    bonus_pcs: data.bonus_pcs,
                    rate: data.rate,
                    disc_percent: data.discPercent,
                    available_stock_pcs: Number(item.total_stock_pcs || 0),
                };
                setDockDismissed(false);
                return [...prev, newRow];
            });

            setItemDialogOpen(false);
        },
        []
    );

    // ─── Derived Financials ─────────────────────────────────────────────────────

    const computedRows = useMemo(() => {
        return rows.map((r) => {
            const billablePcs = r.qty_carton * r.packing + r.qty_pcs;
            const totalPcs = (r.qty_carton + r.bonus_full) * r.packing + (r.qty_pcs + r.bonus_pcs);
            const netRate = r.disc_percent > 0 ? r.rate * (1 - r.disc_percent / 100) : r.rate;
            const grossLine = Math.round(billablePcs * r.rate * 100) / 100;
            const subtotal = Math.round(billablePcs * netRate * 100) / 100;
            const discAmount = Math.max(0, Math.round((grossLine - subtotal) * 100) / 100);
            const isStockExceeded = totalPcs > r.available_stock_pcs;
            return { ...r, item_id: r.product_id, billablePcs, totalPcs, netRate, subtotal, discAmount, isStockExceeded };
        });
    }, [rows]);

    // Shared Up/Down arrow key row navigation (exact hook used in Sales Edit)
    const {
        selectedRowId,
        setRowRef,
        setCellRef,
        selectRow,
        handleCellKeyDown,
        focusRowAtIndex,
    } = useInvoiceRowNavigation({
        rows: computedRows,
        isModalOpen: itemDialogOpen,
        onRowFocus: () => {
            setDockDismissed(false);
        },
    });

    // Auto-focus first item row's Full qty input on load (matching Sales Edit)
    useEffect(() => {
        const timer = setTimeout(() => {
            if (computedRows.length > 0) {
                focusRowAtIndex(0, "full");
            }
        }, 80);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const totals = useMemo(() => {
        const grossSubtotal = computedRows.reduce((acc, r) => acc + r.subtotal, 0);
        const itemDiscTotal = computedRows.reduce((acc, r) => acc + r.discAmount, 0);
        const totalPieces = computedRows.reduce((acc, r) => acc + r.totalPcs, 0);
        const stockWarningCount = computedRows.filter((r) => r.isStockExceeded).length;
        const finalPayable = Math.max(0, grossSubtotal - extraDiscount + courier);
        const hasStockWarnings = stockWarningCount > 0;
        return {
            grossSubtotal,
            itemDiscTotal,
            totalPieces,
            stockWarningCount,
            finalPayable,
            hasStockWarnings,
        };
    }, [computedRows, extraDiscount, courier]);

    // Active row & dock item for ItemIntelligenceDock
    const activeRowIndex = useMemo(
        () => computedRows.findIndex((r) => r.id === selectedRowId),
        [computedRows, selectedRowId]
    );
    const activeDockRow = activeRowIndex >= 0 ? computedRows[activeRowIndex] : null;
    const activeDockItem = useMemo<DockItem | null>(() => {
        if (!activeDockRow) return null;
        return itemsById.get(Number(activeDockRow.product_id)) ?? null;
    }, [activeDockRow, itemsById]);

    // ─── Save Handler ───────────────────────────────────────────────────────────

    const handleSaveOrder = (e: React.FormEvent) => {
        e.preventDefault();
        if (rows.length === 0) {
            alert("Please add at least one item before updating.");
            return;
        }
        setIsSaving(true);
        router.post(
            `/online-orders/${order.id}/update`,
            {
                items: computedRows.map((r) => ({
                    product_id: r.product_id,
                    qty_carton: r.qty_carton,
                    qty_pcs: r.qty_pcs,
                    bonus_qty_carton: r.bonus_full,
                    bonus_qty_pcs: r.bonus_pcs,
                    unit_price: r.rate,
                    discount_percent: r.disc_percent,
                })),
                discount_type: extraDiscount > 0 ? "fixed" : "none",
                discount_rate: extraDiscount,
                delivery_charges: courier,
                internal_notes: internalNotes,
            },
            {
                onFinish: () => setIsSaving(false),
            }
        );
    };

    // currentRows for ItemRegistryDialog duplicate detection
    const currentRowsForDialog = useMemo(
        () =>
            rows.map((r) => ({
                id: r.id,
                product_id: r.product_id,
                item_id: r.product_id,
                qty_carton: r.qty_carton,
                qty_pcs: r.qty_pcs,
                rate: r.rate,
            })),
        [rows]
    );

    const statusLabel = String(order.status || "pending").replace(/_/g, " ");

    // ─── Render ──────────────────────────────────────────────────────────────────

    return (
        <SidebarProvider>
            <AppSidebar variant="inset" />
            <SidebarInset className="bg-zinc-50 dark:bg-zinc-950 min-w-0 overflow-x-hidden flex flex-col md:h-screen md:overflow-hidden">
                <SiteHeader breadcrumbs={breadcrumbs} />
                <Head title={`Edit Order #${order.order_no} - Haramain Traders`} />

                <div
                    className={cn(
                        "flex-1 flex flex-col w-full p-3 md:p-4 gap-3 min-w-0 min-h-0 md:overflow-hidden",
                        !showRightSidebar && "pb-20 md:pb-[74px]"
                    )}
                >
                    {/* ── Mobile Control Deck ── */}
                    <div className="block md:hidden">
                        <Card className={`p-3 ${CARD_BASE} ${PREMIUM_ROUNDING_MD} space-y-3 relative overflow-hidden`}>
                            <div className={`absolute top-0 left-0 w-full h-0.5 ${ACCENT_GRADIENT}`} />

                            <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                    <div className="text-[10px] font-black uppercase tracking-wider text-zinc-400">
                                        Online Order
                                    </div>
                                    <div className="font-mono text-sm font-black text-orange-600 truncate">
                                        {order.order_no}
                                    </div>
                                </div>
                                <div className="flex items-center gap-1.5 h-8 px-2.5 border rounded-md bg-emerald-500/10 border-emerald-500/20 shrink-0">
                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                    <span className="text-emerald-700 dark:text-emerald-400 text-[10px] font-black uppercase tracking-wider">
                                        {statusLabel}
                                    </span>
                                </div>
                            </div>

                            <div className="h-9 px-3 flex items-center justify-between font-bold text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md">
                                <span className="truncate flex items-center gap-1.5">
                                    <User size={12} className="text-orange-500 shrink-0" />
                                    <span className="truncate">
                                        {order.customer_user?.name}
                                        {order.customer_user?.business_name
                                            ? ` (${order.customer_user.business_name})`
                                            : ""}
                                    </span>
                                </span>
                                {order.customer_user?.mobile && (
                                    <span className="text-[10px] text-zinc-400 font-mono shrink-0 ml-2">
                                        {order.customer_user.mobile}
                                    </span>
                                )}
                            </div>

                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="w-full text-xs text-muted-foreground flex items-center justify-center gap-1 h-8 hover:bg-transparent border border-zinc-200 dark:border-zinc-800 rounded-lg"
                                onClick={() => setShowMobileDetails(!showMobileDetails)}
                            >
                                {showMobileDetails ? "Hide Details" : "Show More Details"}
                                {showMobileDetails ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                            </Button>

                            <div
                                className={`overflow-hidden transition-all duration-300 ease-in-out ${
                                    showMobileDetails ? "max-h-[400px] opacity-100" : "max-h-0 opacity-0"
                                }`}
                            >
                                <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-zinc-100 dark:border-zinc-800 text-xs">
                                    <TechLabel label="Invoice Date" icon={CalendarIcon}>
                                        <div className="h-8 px-2.5 flex items-center font-mono text-xs font-bold bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md">
                                            {orderDate}
                                        </div>
                                    </TechLabel>
                                    <TechLabel label="Invoice Time" icon={Clock}>
                                        <div className="h-8 px-2.5 flex items-center font-mono text-xs font-bold bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md">
                                            {orderTime}
                                        </div>
                                    </TechLabel>
                                    <TechLabel label="Account Code">
                                        <div className="h-8 px-2.5 flex items-center font-mono text-xs font-bold bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md">
                                            {accountCodeDisplay}
                                        </div>
                                    </TechLabel>
                                    <TechLabel label="Channel">
                                        <div className="h-8 px-2.5 flex items-center font-bold text-[11px] text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 rounded-md">
                                            ONLINE
                                        </div>
                                    </TechLabel>
                                    <TechLabel label="Days">
                                        <div className="h-8 px-2.5 flex items-center font-mono text-xs font-bold bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md">
                                            {creditDaysDisplay}
                                        </div>
                                    </TechLabel>
                                    <TechLabel label="Limit">
                                        <div className="h-8 px-2.5 flex items-center font-mono text-xs font-bold bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md">
                                            {creditLimitDisplay}
                                        </div>
                                    </TechLabel>
                                </div>
                            </div>
                        </Card>
                    </div>

                    {/* ── Desktop Control Deck (Matching Sales Edit Inline Header) ── */}
                    <div className="hidden md:block min-w-0">
                        <Card
                            className={`px-3 xl:px-4 py-3 ${CARD_BASE} ${PREMIUM_ROUNDING_MD} flex flex-row flex-wrap xl:flex-nowrap items-end justify-between gap-2.5 xl:gap-3 relative overflow-hidden min-w-0`}
                        >
                            <div className={`absolute top-0 left-0 w-full h-0.5 ${ACCENT_GRADIENT}`} />

                            <TechLabel label="Invoice Date" icon={CalendarIcon} className="space-y-1.5 shrink-0">
                                <div
                                    className={`w-28 xl:w-32 h-9 px-2.5 flex items-center justify-center font-mono text-xs font-bold bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 ${PREMIUM_ROUNDING_MD}`}
                                >
                                    {orderDate}
                                </div>
                            </TechLabel>

                            <TechLabel label="Invoice Time" icon={Clock} className="space-y-1.5 shrink-0">
                                <div
                                    className={`w-24 xl:w-28 h-9 px-2.5 flex items-center justify-center font-mono text-xs font-bold text-orange-600 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 ${PREMIUM_ROUNDING_MD}`}
                                >
                                    {orderTime}
                                </div>
                            </TechLabel>

                            <TechLabel
                                label="Customer / Account"
                                icon={User}
                                className="space-y-1.5 flex-1 min-w-[200px]"
                            >
                                <div
                                    className={`h-9 px-3 flex items-center justify-between gap-2 font-bold text-xs uppercase bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 ${PREMIUM_ROUNDING_MD}`}
                                >
                                    <span className="truncate text-zinc-900 dark:text-zinc-100">
                                        {order.customer_user?.name}
                                        {order.customer_user?.business_name
                                            ? ` (${order.customer_user.business_name})`
                                            : ""}
                                    </span>
                                    {order.customer_user?.mobile && (
                                        <span className="text-[10px] text-zinc-400 font-mono shrink-0">
                                            {order.customer_user.mobile}
                                        </span>
                                    )}
                                </div>
                            </TechLabel>

                            <TechLabel label="Account Code" className="space-y-1.5 shrink-0 hidden 2xl:block">
                                <div
                                    className={`w-20 h-9 flex items-center justify-center font-mono text-xs font-bold text-zinc-600 dark:text-zinc-300 bg-zinc-100/60 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-800 ${PREMIUM_ROUNDING_MD}`}
                                >
                                    {accountCodeDisplay}
                                </div>
                            </TechLabel>

                            <TechLabel label="Days" className="space-y-1.5 shrink-0 hidden 2xl:block">
                                <div
                                    className={`w-14 h-9 flex items-center justify-center font-mono text-xs font-bold text-zinc-600 dark:text-zinc-300 bg-zinc-100/60 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-800 ${PREMIUM_ROUNDING_MD}`}
                                >
                                    {creditDaysDisplay}
                                </div>
                            </TechLabel>

                            <TechLabel label="Limit" className="space-y-1.5 shrink-0 hidden 2xl:block">
                                <div
                                    className={`w-24 h-9 px-2 flex items-center justify-center font-mono text-xs font-bold text-zinc-600 dark:text-zinc-300 bg-zinc-100/60 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-800 ${PREMIUM_ROUNDING_MD}`}
                                >
                                    {creditLimitDisplay}
                                </div>
                            </TechLabel>

                            <TechLabel label="Bill No" icon={Hash} className="space-y-1.5 shrink-0">
                                <div
                                    className={`w-36 xl:w-40 h-9 px-2 flex items-center justify-center font-mono text-xs font-black bg-orange-50/50 dark:bg-orange-950/20 text-orange-600 border border-orange-200 dark:border-orange-900/50 ${PREMIUM_ROUNDING_MD}`}
                                >
                                    {order.order_no}
                                </div>
                            </TechLabel>

                            <TechLabel label="Channel" className="space-y-1.5 shrink-0">
                                <div
                                    className={`w-20 h-9 flex items-center justify-center font-black text-[10px] tracking-widest text-emerald-700 dark:text-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 ${PREMIUM_ROUNDING_MD}`}
                                >
                                    ONLINE
                                </div>
                            </TechLabel>

                            <TechLabel label="Items" className="space-y-1.5 shrink-0">
                                <div
                                    className={`w-12 xl:w-14 h-9 flex items-center justify-center font-mono text-xs font-black bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 ${PREMIUM_ROUNDING_MD}`}
                                >
                                    {computedRows.length}
                                </div>
                            </TechLabel>

                            <TechLabel label="Status" className="space-y-1.5 shrink-0">
                                <div
                                    className={`flex items-center gap-1.5 h-9 px-2.5 xl:px-3 border ${PREMIUM_ROUNDING_MD} bg-emerald-500/5 border-emerald-500/20`}
                                >
                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                    <span className="text-emerald-700 dark:text-emerald-400 text-[10px] font-black uppercase tracking-wider whitespace-nowrap">
                                        {statusLabel}
                                    </span>
                                </div>
                            </TechLabel>
                        </Card>
                    </div>

                    {/* ── Compact Stock Alert Strip ── */}
                    {totals.hasStockWarnings && (
                        <div className="px-3 py-2 bg-amber-50/90 dark:bg-amber-950/30 border border-amber-300/80 dark:border-amber-800/70 rounded-lg flex items-center justify-between gap-2.5 text-xs text-amber-900 dark:text-amber-200">
                            <div className="flex items-center gap-2 min-w-0">
                                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                                <span className="truncate">
                                    <strong>Warehouse Stock Alert:</strong> {totals.stockWarningCount}{" "}
                                    {totals.stockWarningCount === 1 ? "item exceeds" : "items exceed"} current warehouse
                                    stock balances. You may still save this order revision.
                                </span>
                            </div>
                        </div>
                    )}

                    {/* ── Mobile Items Header ── */}
                    <div className="block md:hidden">
                        <div className="flex justify-between items-center px-1">
                            <h3 className="font-bold text-sm uppercase tracking-wider flex items-center gap-2 text-zinc-800 dark:text-zinc-200">
                                <ListRestart className="text-orange-600" size={16} /> Order Items ({computedRows.length})
                            </h3>
                            <Button
                                type="button"
                                size="sm"
                                onClick={() => setItemDialogOpen(true)}
                                className="bg-orange-600 hover:bg-orange-700 text-white h-8 text-xs font-bold shadow-sm"
                            >
                                <Plus size={14} className="mr-1" /> Add Item
                            </Button>
                        </div>
                    </div>

                    {/* ── Main Workspace & Collapsible Right Sidebar (Matching Sales Edit) ── */}
                    <div
                        className={cn(
                            "flex-1 flex flex-col lg:flex-row min-h-0 min-w-0 items-stretch",
                            showRightSidebar ? "gap-4" : "gap-0"
                        )}
                    >
                        {/* Left Area: Full-Height Items Table Card */}
                        <div className="flex-1 flex flex-col min-w-0 min-h-0 h-full">
                            <Card className="p-0 overflow-hidden gap-0 border-0 md:border border-zinc-200 dark:border-zinc-800 shadow-none md:shadow-sm bg-transparent md:bg-card min-w-0 flex-1 min-h-0 flex flex-col justify-between h-full">
                                <div className="overflow-visible md:overflow-x-auto min-w-0 flex-1 min-h-0 flex flex-col">
                                    <div className="w-full md:min-w-[950px] xl:min-w-0 flex-1 min-h-0 flex flex-col">
                                        {/* Desktop Table Header (Matching Sales Edit) */}
                                        <div className="hidden md:grid grid-cols-12 bg-zinc-50 dark:bg-zinc-900/80 p-3 border-b border-zinc-100 dark:border-zinc-800 shrink-0 z-20 items-center">
                                            <div className="col-span-4 text-[10px] font-black uppercase tracking-widest">
                                                Item Identification
                                            </div>
                                            <div className="col-span-1 text-center text-[10px] font-black uppercase tracking-widest">
                                                Full
                                            </div>
                                            <div className="col-span-1 text-center text-[10px] font-black uppercase tracking-widest">
                                                Pcs
                                            </div>
                                            <div className="col-span-1 text-center text-[10px] font-black uppercase tracking-widest">
                                                B.Full
                                            </div>
                                            <div className="col-span-1 text-center text-[10px] font-black uppercase tracking-widest">
                                                B.Pcs
                                            </div>
                                            <div className="col-span-1 text-center text-[10px] font-black uppercase tracking-widest">
                                                Rate
                                            </div>
                                            <div className="col-span-1 text-center text-[10px] font-black uppercase tracking-widest">
                                                Disc %
                                            </div>
                                            <div className="col-span-1 text-center text-[10px] font-black uppercase tracking-widest">
                                                After
                                            </div>
                                            <div className="col-span-1 text-right text-[10px] font-black uppercase tracking-widest">
                                                Subtotal
                                            </div>
                                        </div>

                                        {/* Table Rows (Scrollable Area Above ItemIntelligenceDock) */}
                                        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar space-y-3 md:space-y-0 text-sm">
                                            {computedRows.map((row, idx) => {
                                                const isSelected = selectedRowId === row.id;
                                                return (
                                                    <React.Fragment key={row.id}>
                                                        {/* Mobile Card View */}
                                                        <div
                                                            onClick={() => selectRow(row)}
                                                            className={cn(
                                                                "block md:hidden p-3 rounded-lg border bg-white dark:bg-card space-y-2.5 shadow-sm transition-colors",
                                                                row.isStockExceeded
                                                                    ? "border-rose-300 bg-rose-50/40 dark:bg-rose-950/20"
                                                                    : isSelected
                                                                        ? "border-orange-400 ring-1 ring-orange-400/30"
                                                                        : "border-zinc-200 dark:border-zinc-800"
                                                            )}
                                                        >
                                                            <div className="flex items-start justify-between gap-2">
                                                                <div className="min-w-0">
                                                                    <div className="text-xs font-black uppercase tracking-tight text-zinc-900 dark:text-zinc-100 truncate">
                                                                        {row.item_name}
                                                                    </div>
                                                                    <div className="flex items-center gap-2 mt-0.5">
                                                                        <span className="text-[10px] font-mono text-zinc-400 font-bold uppercase">
                                                                            {row.item_code || `ID: ${String(row.product_id).padStart(5, "0")}`}
                                                                        </span>
                                                                        {row.isStockExceeded && (
                                                                            <span className="text-[10px] text-rose-600 font-bold inline-flex items-center gap-0.5">
                                                                                <AlertTriangle className="w-3 h-3" /> Exceeds stock
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        removeRow(idx);
                                                                    }}
                                                                    className="h-7 w-7 shrink-0 flex items-center justify-center text-rose-500 hover:bg-rose-50 rounded"
                                                                >
                                                                    <Trash2 size={14} />
                                                                </button>
                                                            </div>

                                                            <div className="grid grid-cols-4 gap-2">
                                                                <div>
                                                                    <div className="text-[9px] font-bold uppercase text-zinc-400 mb-0.5">Full</div>
                                                                    <Input
                                                                        type="number"
                                                                        min={0}
                                                                        value={row.qty_carton || ""}
                                                                        onChange={(e) =>
                                                                            updateRow(idx, { qty_carton: toNumber(e.target.value) })
                                                                        }
                                                                        className="h-8 text-center font-mono text-xs font-bold"
                                                                    />
                                                                </div>
                                                                <div>
                                                                    <div className="text-[9px] font-bold uppercase text-zinc-400 mb-0.5">Pcs</div>
                                                                    {row.packing > 1 ? (
                                                                        <Input
                                                                            type="number"
                                                                            min={0}
                                                                            value={row.qty_pcs || ""}
                                                                            onChange={(e) =>
                                                                                updateRow(idx, { qty_pcs: toNumber(e.target.value) })
                                                                            }
                                                                            className="h-8 text-center font-mono text-xs font-bold"
                                                                        />
                                                                    ) : (
                                                                        <div className="h-8 flex items-center justify-center text-xs text-zinc-300 border rounded-md bg-zinc-50">
                                                                            --
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                <div>
                                                                    <div className="text-[9px] font-bold uppercase text-zinc-400 mb-0.5">Rate</div>
                                                                    <Input
                                                                        type="number"
                                                                        step="any"
                                                                        min={0}
                                                                        value={row.rate || ""}
                                                                        onChange={(e) =>
                                                                            updateRow(idx, { rate: toNumber(e.target.value) })
                                                                        }
                                                                        className="h-8 text-right font-mono text-xs font-bold"
                                                                    />
                                                                </div>
                                                                <div>
                                                                    <div className="text-[9px] font-bold uppercase text-zinc-400 mb-0.5">Disc %</div>
                                                                    <Input
                                                                        type="number"
                                                                        step="any"
                                                                        min={0}
                                                                        max={100}
                                                                        value={row.disc_percent || ""}
                                                                        onChange={(e) =>
                                                                            updateRow(idx, { disc_percent: toNumber(e.target.value) })
                                                                        }
                                                                        className="h-8 text-center font-mono text-xs text-rose-600"
                                                                    />
                                                                </div>
                                                            </div>

                                                            <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800">
                                                                <span className="text-[10px] font-mono text-zinc-500">
                                                                    After: <strong>Rs {formatAmount(row.netRate)}</strong>
                                                                </span>
                                                                <span className="text-sm font-black italic text-zinc-900 dark:text-zinc-100">
                                                                    Rs {formatAmount(row.subtotal)}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        {/* Desktop 12-Col Grid Row (Matching Sales Edit + Up/Down Arrow Keys) */}
                                                        <div
                                                            ref={setRowRef(row.id)}
                                                            onClick={() => selectRow(row)}
                                                            className={cn(
                                                                "hidden md:grid grid-cols-12 gap-2 p-2 items-center border-b transition-colors group",
                                                                row.isStockExceeded
                                                                    ? "bg-rose-50/70 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/50 shadow-[inset_4px_0_0_0_#f43f5e]"
                                                                    : isSelected
                                                                        ? "bg-orange-50/80 dark:bg-orange-950/25 border-orange-200 dark:border-orange-900/60 shadow-[inset_4px_0_0_0_#f97316]"
                                                                        : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/30 border-b-zinc-50 dark:border-b-zinc-900/50",
                                                                isSelected && row.isStockExceeded && "ring-1 ring-inset ring-orange-400"
                                                            )}
                                                        >
                                                            {/* 1. Item Identification (Matching Sales Edit) */}
                                                            <div className="col-span-4 min-w-0">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        selectRow(row);
                                                                        setItemDialogOpen(true);
                                                                    }}
                                                                    className="flex flex-col text-left group/item w-full rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/50 cursor-pointer"
                                                                >
                                                                    <div className="flex items-center gap-1.5 flex-wrap">
                                                                        <span
                                                                            className={cn(
                                                                                "text-xs font-black uppercase tracking-tighter truncate transition-colors",
                                                                                row.isStockExceeded
                                                                                    ? "text-rose-700 dark:text-rose-400"
                                                                                    : "dark:text-zinc-100 group-hover/item:text-orange-500"
                                                                            )}
                                                                        >
                                                                            {row.item_name}
                                                                        </span>
                                                                        {row.isStockExceeded && (
                                                                            <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[8px] font-black uppercase tracking-wider shrink-0">
                                                                                Low Stock
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    <span
                                                                        className={cn(
                                                                            "text-[9px] font-mono font-bold uppercase tracking-widest",
                                                                            row.isStockExceeded
                                                                                ? "text-rose-500/80 dark:text-rose-400/70"
                                                                                : "text-zinc-400"
                                                                        )}
                                                                    >
                                                                        {row.item_code
                                                                            ? row.item_code
                                                                            : `ID: ${String(row.product_id).padStart(5, "0")}`}
                                                                    </span>
                                                                </button>
                                                            </div>

                                                            {/* 2. Full (Cartons Input) */}
                                                            <div className="col-span-1">
                                                                <Input
                                                                    ref={setCellRef(row.id, "full")}
                                                                    type="number"
                                                                    min={0}
                                                                    value={row.qty_carton || ""}
                                                                    onChange={(e) =>
                                                                        updateRow(idx, { qty_carton: toNumber(e.target.value) })
                                                                    }
                                                                    onFocus={() => selectRow(row)}
                                                                    onClick={() => selectRow(row)}
                                                                    onKeyDown={(e) => handleCellKeyDown(e, idx, "full")}
                                                                    className="h-8 text-center font-mono text-[10px] font-black border-zinc-200 dark:border-zinc-700 focus:border-orange-500 transition-all"
                                                                />
                                                            </div>

                                                            {/* 3. Pcs (Loose pieces Input or -- if packing <= 1) */}
                                                            <div className="col-span-1">
                                                                {row.packing > 1 ? (
                                                                    <Input
                                                                        ref={setCellRef(row.id, "pcs")}
                                                                        type="number"
                                                                        min={0}
                                                                        value={row.qty_pcs || ""}
                                                                        onChange={(e) =>
                                                                            updateRow(idx, {
                                                                                qty_pcs: toNumber(e.target.value),
                                                                            })
                                                                        }
                                                                        onFocus={() => selectRow(row)}
                                                                        onClick={() => selectRow(row)}
                                                                        onKeyDown={(e) => handleCellKeyDown(e, idx, "pcs")}
                                                                        className="h-8 text-center font-mono text-[10px] font-black border-zinc-200 dark:border-zinc-700 focus:border-orange-500 transition-all"
                                                                    />
                                                                ) : (
                                                                    <div className="h-8 flex items-center justify-center text-[10px] text-zinc-300 font-bold uppercase tracking-tighter">
                                                                        --
                                                                    </div>
                                                                )}
                                                            </div>

                                                            {/* 4. B.Full (Bonus Cartons Input) */}
                                                            <div className="col-span-1 border-l border-zinc-100 dark:border-zinc-800">
                                                                <Input
                                                                    ref={setCellRef(row.id, "bonus_full")}
                                                                    type="number"
                                                                    min={0}
                                                                    value={row.bonus_full || ""}
                                                                    onChange={(e) =>
                                                                        updateRow(idx, {
                                                                            bonus_full: toNumber(e.target.value),
                                                                        })
                                                                    }
                                                                    onFocus={() => selectRow(row)}
                                                                    onClick={() => selectRow(row)}
                                                                    onKeyDown={(e) => handleCellKeyDown(e, idx, "bonus_full")}
                                                                    placeholder=""
                                                                    className="h-8 text-center font-mono text-[10px] font-black border-zinc-200 dark:border-zinc-700 focus:border-emerald-500 transition-all opacity-50 focus:opacity-100"
                                                                />
                                                            </div>

                                                            {/* 5. B.Pcs (Bonus Pieces Input or -- if packing <= 1) */}
                                                            <div className="col-span-1">
                                                                {row.packing > 1 ? (
                                                                    <Input
                                                                        ref={setCellRef(row.id, "bonus_pcs")}
                                                                        type="number"
                                                                        min={0}
                                                                        value={row.bonus_pcs || ""}
                                                                        onChange={(e) =>
                                                                            updateRow(idx, {
                                                                                bonus_pcs: toNumber(e.target.value),
                                                                            })
                                                                        }
                                                                        onFocus={() => selectRow(row)}
                                                                        onClick={() => selectRow(row)}
                                                                        onKeyDown={(e) => handleCellKeyDown(e, idx, "bonus_pcs")}
                                                                        placeholder=""
                                                                        className="h-8 text-center font-mono text-[10px] font-black border-zinc-200 dark:border-zinc-700 focus:border-emerald-500 transition-all opacity-50 focus:opacity-100"
                                                                    />
                                                                ) : (
                                                                    <div className="h-8 flex items-center justify-center text-[10px] text-zinc-300 font-bold uppercase tracking-tighter">
                                                                        --
                                                                    </div>
                                                                )}
                                                            </div>

                                                            {/* 6. Rate Input */}
                                                            <div className="col-span-1">
                                                                <Input
                                                                    ref={setCellRef(row.id, "rate")}
                                                                    type="number"
                                                                    step="any"
                                                                    min={0}
                                                                    value={row.rate || ""}
                                                                    onChange={(e) =>
                                                                        updateRow(idx, { rate: toNumber(e.target.value) })
                                                                    }
                                                                    onFocus={() => selectRow(row)}
                                                                    onClick={() => selectRow(row)}
                                                                    onKeyDown={(e) => handleCellKeyDown(e, idx, "rate")}
                                                                    className="h-8 text-right font-mono text-[10px] border-zinc-200 dark:border-zinc-700 focus:border-orange-500 transition-all"
                                                                />
                                                            </div>

                                                            {/* 7. Disc % Input */}
                                                            <div className="col-span-1 bg-rose-50/10 dark:bg-rose-900/5 rounded px-1">
                                                                <Input
                                                                    ref={setCellRef(row.id, "disc")}
                                                                    type="number"
                                                                    step="any"
                                                                    min={0}
                                                                    max={100}
                                                                    value={row.disc_percent || ""}
                                                                    onChange={(e) =>
                                                                        updateRow(idx, {
                                                                            disc_percent: toNumber(e.target.value),
                                                                        })
                                                                    }
                                                                    onFocus={() => selectRow(row)}
                                                                    onClick={() => selectRow(row)}
                                                                    onKeyDown={(e) => handleCellKeyDown(e, idx, "disc")}
                                                                    className="h-8 border-none bg-transparent text-center font-mono text-[10px]"
                                                                />
                                                            </div>

                                                            {/* 8. After (Net Rate Display) */}
                                                            <div className="col-span-1">
                                                                <div className="text-right font-mono text-[11px] h-8 flex items-center justify-end px-1 border rounded text-zinc-900 dark:text-zinc-100 bg-zinc-50 dark:bg-zinc-900 border-zinc-100 dark:border-zinc-800">
                                                                    {formatAmount(row.netRate)}
                                                                </div>
                                                            </div>

                                                            {/* 9. Subtotal + Hover-Revealed Delete Button */}
                                                            <div className="col-span-1 flex items-center justify-end gap-2 pr-2">
                                                                <div className="text-right font-black text-[11px] tracking-tighter text-zinc-900 dark:text-zinc-100 italic tabular-nums">
                                                                    {formatAmount(row.subtotal)}
                                                                </div>
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        removeRow(idx);
                                                                    }}
                                                                    title="Delete Row"
                                                                    className="opacity-0 group-hover:opacity-100 h-6 w-6 shrink-0 flex items-center justify-center text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded transition-all"
                                                                >
                                                                    <Trash2 size={12} />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </React.Fragment>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>

                                {/* Bottom Slide-Up Item Intelligence Dock (Reused from Sales Edit) */}
                                <ItemIntelligenceDock
                                    item={activeDockItem}
                                    open={!dockDismissed && activeDockItem !== null}
                                    customerCategory={customerCategory}
                                    currentRowRate={activeDockRow?.rate}
                                    onApplyRate={(rate) => {
                                        if (activeRowIndex >= 0) {
                                            updateRow(activeRowIndex, { rate });
                                        }
                                    }}
                                    onClose={() => setDockDismissed(true)}
                                />

                                {/* Table Footer Toolbar (Matching Sales Edit Style) */}
                                <div className="hidden md:flex bg-zinc-50/80 dark:bg-zinc-900/40 border-t border-zinc-200 dark:border-zinc-800 p-3 items-center justify-between mt-auto">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setItemDialogOpen(true)}
                                        className="h-8 px-3 flex items-center gap-2 font-black rounded-md group transition-all text-orange-600 hover:text-orange-700 hover:bg-orange-50 dark:hover:bg-orange-900/20 border border-dashed border-orange-300 dark:border-orange-800 hover:border-orange-500"
                                    >
                                        <Plus size={15} className="transition-transform group-hover:rotate-90" />
                                        <span className="text-[10px] uppercase tracking-widest">Select Product</span>
                                        <kbd className="px-1 py-0.5 text-[8px] font-mono bg-orange-100/80 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 rounded">
                                            F2
                                        </kbd>
                                    </Button>

                                    <div className="flex items-center gap-6">
                                        <div className="flex items-center gap-2">
                                            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
                                                Lines
                                            </span>
                                            <span className="text-sm font-black font-mono text-zinc-900 dark:text-zinc-100">
                                                {computedRows.length}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
                                                Total Pcs
                                            </span>
                                            <span className="text-sm font-black font-mono text-zinc-900 dark:text-zinc-100">
                                                {totals.totalPieces.toLocaleString()}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
                                                Disc Total
                                            </span>
                                            <span className="text-sm font-black font-mono text-rose-600">
                                                {totals.itemDiscTotal > 0 ? `-${formatAmount(totals.itemDiscTotal)}` : "0"}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </Card>
                        </div>

                        {/* Right Sidebar: Collapsible Summary & Online Order Actions (Matching Sales Edit) */}
                        <div
                            className={cn(
                                "transition-all duration-300 ease-in-out relative flex flex-col min-w-0",
                                showRightSidebar
                                    ? "w-full lg:w-72 xl:w-80 opacity-100 shrink-0"
                                    : "w-0 lg:w-0 opacity-0 pointer-events-none overflow-hidden"
                            )}
                        >
                            {/* Collapse/Expand Sidebar Tab */}
                            <div className="hidden lg:flex absolute top-1/2 -left-4 -translate-y-1/2 z-40 group">
                                <button
                                    type="button"
                                    onClick={() => setShowRightSidebar(!showRightSidebar)}
                                    title={showRightSidebar ? "Collapse Summary Panel" : "Expand Summary Panel"}
                                    className="w-8 h-12 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg flex items-center justify-center shadow-lg group-hover:bg-orange-50 dark:group-hover:bg-zinc-800 transition-all text-orange-500"
                                >
                                    {showRightSidebar ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
                                </button>
                            </div>

                            <Card className={`${CARD_BASE} flex-1 h-full flex flex-col shadow-xl shadow-zinc-200/20 dark:shadow-none min-h-0 overflow-hidden`}>
                                <div className="flex-1 overflow-y-auto min-h-0 custom-scrollbar p-4 flex flex-col gap-3.5">
                                    {/* Header: Gross Subtotal */}
                                    <div className="flex flex-col gap-1 pb-2.5 border-b border-zinc-100 dark:border-zinc-800">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                                                Items Subtotal
                                            </span>
                                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[9px] font-black uppercase tracking-wider">
                                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                                Ready
                                            </span>
                                        </div>
                                        <div className="text-2xl font-black tracking-tight text-zinc-900 dark:text-zinc-100 italic tabular-nums">
                                            <span className="text-xs font-semibold mr-1 not-italic text-zinc-500">Rs</span>
                                            {formatAmount(totals.grossSubtotal)}
                                        </div>
                                        {totals.itemDiscTotal > 0 && (
                                            <div className="flex items-center justify-between text-[11px] font-mono text-rose-600">
                                                <span>Item Discounts</span>
                                                <span>-Rs {formatAmount(totals.itemDiscTotal)}</span>
                                            </div>
                                        )}
                                    </div>

                                    {/* Courier & Extra Discount Compact 2-Col */}
                                    <div className="grid grid-cols-2 gap-2.5">
                                        <TechLabel label="Courier / Delivery">
                                            <Input
                                                type="number"
                                                min={0}
                                                value={courier}
                                                onChange={(e) => setCourier(Math.max(0, Number(e.target.value)))}
                                                placeholder="0"
                                                className="h-9 text-xs font-bold font-mono text-center bg-zinc-50 dark:bg-zinc-900"
                                            />
                                        </TechLabel>

                                        <TechLabel label="Extra Discount">
                                            <Input
                                                type="number"
                                                min={0}
                                                value={extraDiscount}
                                                onChange={(e) => setExtraDiscount(Math.max(0, Number(e.target.value)))}
                                                placeholder="0"
                                                className="h-9 text-xs font-bold font-mono text-center text-rose-600 bg-rose-50/40 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/40"
                                            />
                                        </TechLabel>
                                    </div>

                                    {/* Revision Notes for Customer */}
                                    <TechLabel label="Revision Notes for Customer" icon={FileText}>
                                        <textarea
                                            rows={3}
                                            value={internalNotes}
                                            onChange={(e) => setInternalNotes(e.target.value)}
                                            placeholder="e.g. Added requested items; adjusted quantities per warehouse stock..."
                                            className="w-full text-xs p-2.5 rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-900 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:ring-1 focus:ring-orange-500 transition-colors resize-none"
                                        />
                                    </TechLabel>

                                    {/* Final Net Payable */}
                                    <div className="mt-auto pt-3 border-t border-zinc-200 dark:border-zinc-800">
                                        <div className="text-[10px] font-black uppercase text-zinc-400 tracking-widest">
                                            Final Net Payable
                                        </div>
                                        <div className="text-3xl font-black text-orange-600 dark:text-orange-500 italic tracking-tight leading-none mt-1 tabular-nums">
                                            <span className="text-sm font-semibold mr-1 not-italic">Rs</span>
                                            {formatAmount(totals.finalPayable)}
                                        </div>
                                    </div>

                                    {/* Action Buttons */}
                                    <div className="pt-1 space-y-2">
                                        <Button
                                            type="button"
                                            onClick={handleSaveOrder}
                                            disabled={isSaving}
                                            className={`w-full h-10 ${ACCENT_GRADIENT} text-white font-black uppercase tracking-wider text-xs shadow-md shadow-orange-500/20 hover:scale-[1.01] active:scale-95 transition-all`}
                                        >
                                            <Save className="w-4 h-4 mr-1.5" />
                                            {isSaving ? "Updating Order..." : "Update Order"}
                                        </Button>

                                        <div className="grid grid-cols-2 gap-2">
                                            {whatsappLink && (
                                                <a
                                                    href={whatsappLink}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="block"
                                                >
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        className="w-full h-9 text-[11px] font-bold border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 px-2"
                                                    >
                                                        <MessageCircle className="w-3.5 h-3.5 mr-1 text-emerald-600 shrink-0" />
                                                        <span className="truncate">WhatsApp</span>
                                                    </Button>
                                                </a>
                                            )}

                                            <a
                                                href={`/online-orders/${order.id}/invoice-pdf`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className={cn("block", !whatsappLink && "col-span-2")}
                                            >
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    className="w-full h-9 text-[11px] font-semibold border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 px-2"
                                                >
                                                    <Printer className="w-3.5 h-3.5 mr-1 shrink-0" />
                                                    <span className="truncate">Print PDF</span>
                                                </Button>
                                            </a>
                                        </div>

                                        <Link href={`/online-orders/${order.id}`} className="block w-full">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                className="w-full h-8 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                                            >
                                                <ArrowLeft className="w-3.5 h-3.5 mr-1" />
                                                Abort Edits / Back to Order
                                            </Button>
                                        </Link>
                                    </div>
                                </div>
                            </Card>
                        </div>
                    </div>

                    {/* ── Sticky Bottom Bar (When Right Sidebar is Collapsed — Matching Sales Edit) ── */}
                    {!showRightSidebar && (
                        <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-xl border-t border-zinc-200 dark:border-zinc-800 px-4 py-2.5 shadow-[0_-10px_30px_rgba(0,0,0,0.12)] transition-all duration-300">
                            <div className="max-w-[1920px] mx-auto flex items-center justify-between gap-3">
                                {/* Left: Financial Summary & Quick Inputs */}
                                <div className="flex items-center gap-3 md:gap-4 flex-1 min-w-0">
                                    <div className="hidden sm:flex flex-col shrink-0">
                                        <span className="text-[9px] font-black uppercase text-zinc-400 tracking-wider">
                                            Subtotal
                                        </span>
                                        <span className="text-sm font-bold text-zinc-700 dark:text-zinc-300 font-mono leading-none">
                                            Rs {formatAmount(totals.grossSubtotal)}
                                        </span>
                                    </div>

                                    <div className="h-7 w-[1px] bg-zinc-200 dark:bg-zinc-800 shrink-0 hidden sm:block" />

                                    <div className="flex flex-col shrink-0">
                                        <span className="text-[9px] font-black uppercase text-zinc-400 tracking-wider">
                                            Final Net Payable
                                        </span>
                                        <span className="text-xl font-black italic tracking-tight leading-none text-orange-600 dark:text-orange-500 tabular-nums">
                                            <span className="text-xs font-semibold not-italic mr-0.5">Rs</span>
                                            {formatAmount(totals.finalPayable)}
                                        </span>
                                    </div>

                                    <div className="h-7 w-[1px] bg-zinc-200 dark:bg-zinc-800 shrink-0 hidden md:block" />

                                    <div className="hidden md:flex items-center gap-1.5 shrink-0">
                                        <span className="text-[9px] font-black uppercase text-zinc-500 tracking-wider">
                                            Courier:
                                        </span>
                                        <Input
                                            type="number"
                                            min={0}
                                            placeholder="0"
                                            value={courier || ""}
                                            onChange={(e) => setCourier(Math.max(0, toNumber(e.target.value)))}
                                            className="h-8 w-20 text-xs font-bold font-mono bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-center"
                                        />
                                    </div>

                                    <div className="hidden md:flex items-center gap-1.5 shrink-0">
                                        <span className="text-[9px] font-black uppercase text-rose-500 tracking-wider">
                                            Extra Disc:
                                        </span>
                                        <Input
                                            type="number"
                                            min={0}
                                            placeholder="0"
                                            value={extraDiscount || ""}
                                            onChange={(e) => setExtraDiscount(Math.max(0, toNumber(e.target.value)))}
                                            className="h-8 w-20 text-xs font-bold font-mono text-rose-600 bg-rose-50/50 border-rose-200 dark:bg-rose-950/20 dark:border-rose-900/30 text-center"
                                        />
                                    </div>

                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setShowRightSidebar(true)}
                                        className={cn(
                                            "hidden lg:inline-flex h-8 px-2.5 text-[11px] font-bold gap-1.5 shrink-0",
                                            internalNotes.trim()
                                                ? "border-orange-300 bg-orange-50/60 text-orange-700"
                                                : "border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300"
                                        )}
                                    >
                                        <FileText size={13} />
                                        <span>{internalNotes.trim() ? "Notes Added" : "Revision Notes"}</span>
                                    </Button>
                                </div>

                                {/* Right: Actions & Expand Sidebar */}
                                <div className="flex items-center gap-2 shrink-0">
                                    {whatsappLink && (
                                        <a
                                            href={whatsappLink}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="hidden sm:block"
                                        >
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                className="h-9 px-2.5 text-xs font-bold border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                                                title="WhatsApp Customer"
                                            >
                                                <MessageCircle className="w-4 h-4 text-emerald-600" />
                                            </Button>
                                        </a>
                                    )}

                                    <a
                                        href={`/online-orders/${order.id}/invoice-pdf`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="hidden sm:block"
                                    >
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="h-9 px-2.5 text-xs font-semibold border-zinc-300 text-zinc-700"
                                            title="Print Order Invoice"
                                        >
                                            <Printer className="w-4 h-4" />
                                        </Button>
                                    </a>

                                    <Link href={`/online-orders/${order.id}`} className="hidden md:block">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            className="h-9 px-2.5 text-xs text-zinc-500 hover:text-zinc-900"
                                            title="Abort Edits / Back to Order"
                                        >
                                            <ArrowLeft className="w-4 h-4" />
                                        </Button>
                                    </Link>

                                    <Button
                                        type="button"
                                        onClick={handleSaveOrder}
                                        disabled={isSaving}
                                        className={`h-9 px-5 ${ACCENT_GRADIENT} text-white font-black uppercase tracking-widest text-xs shadow-lg shadow-orange-500/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center gap-1.5`}
                                    >
                                        <Save className="w-3.5 h-3.5" />
                                        <span>{isSaving ? "Updating..." : "Update Order"}</span>
                                    </Button>

                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setShowRightSidebar(true)}
                                        className="h-9 w-9 p-0 text-orange-500 hover:bg-orange-50 dark:hover:bg-zinc-800 rounded-lg shrink-0"
                                        title="Expand Full Summary Panel"
                                    >
                                        <ChevronLeft size={18} />
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* ── Item Registry Dialog (Exact dialog from Sales) ── */}
                <ItemRegistryDialog
                    open={itemDialogOpen}
                    onOpenChange={setItemDialogOpen}
                    items={items}
                    customerCategory={customerCategory}
                    currentRows={currentRowsForDialog}
                    onAddUpdate={handleItemRegistryAdd}
                />
            </SidebarInset>
        </SidebarProvider>
    );
}
