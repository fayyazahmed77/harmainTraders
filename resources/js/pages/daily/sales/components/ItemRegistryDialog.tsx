import React, { useState, useMemo, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Dialog,
    DialogContent,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { formatAmount } from "@/lib/format-utils";
import {
    Box,
    Search,
    Plus,
    Check,
    PackageSearch,
    X,
    Layers,
    CalendarDays,
    Banknote,
    MapPin,
    Info,
    ArrowUpRight,
    CheckCircle,
    AlertTriangle,
    Pencil
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { DuplicateItemActionPopover, ExistingLineMatch } from "./DuplicateItemActionPopover";

interface Item {
    id: number;
    code?: string;
    title: string;
    short_name?: string;
    is_active?: boolean | number;
    company?: string;
    category?: string;
    trade_price?: number;
    retail?: number;
    packing_qty?: number;
    packing_full?: number;
    pcs?: number;
    shelf?: string;
    scheme?: string;
    scheme2?: string;
    gst_percent?: number;
    discount?: number;
    total_stock_pcs?: number;
    pt2?: number; pt3?: number; pt4?: number; pt5?: number; pt6?: number; pt7?: number;
    last_purchase_date?: string;
    last_purchase_full?: number;
    last_purchase_pcs?: number;
    last_purchase_rate?: number;
    last_supplier?: string;
    has_purchases?: boolean;
    avg_purchase_rate?: number;
    has_sales?: boolean;
    avg_sale_rate?: number;
}

interface ItemRegistryDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    items: Item[];
    customerCategory: string | null;
    currentRows: any[];
    originalUsageByItem?: Record<number, number>;
    onAddUpdate: (
        item: Item,
        data: { full: number; pcs: number; bonus_full: number; bonus_pcs: number; rate: number; discPercent: number },
        options?: { mode: 'add' | 'edit'; targetRowId?: number | null }
    ) => void;
}

const toNumber = (v: any) => {
    const n = Number(v);
    return Number.isNaN(n) ? 0 : n;
};

const formatDate = (dateStr?: string | null): string => {
    if (!dateStr) return 'INITIAL_STOCK';
    const date = new Date(dateStr.includes('T') ? dateStr : dateStr + 'T00:00:00');
    if (isNaN(date.getTime())) return dateStr;
    return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
};

const ACCENT_GRADIENT = "bg-gradient-to-br from-orange-400 via-orange-500 to-orange-600";

export const ItemRegistryDialog: React.FC<ItemRegistryDialogProps> = ({
    open,
    onOpenChange,
    items,
    customerCategory,
    currentRows,
    originalUsageByItem,
    onAddUpdate,
}) => {
    const [itemSearch, setItemSearch] = useState("");
    const [selectedIndex, setSelectedIndex] = useState<number>(0);
    const [selectedItemForQty, setSelectedItemForQty] = useState<Item | null>(null);
    const [editorMode, setEditorMode] = useState<'add' | 'edit'>('add');
    const [targetRowId, setTargetRowId] = useState<number | null>(null);
    const [duplicatePromptItem, setDuplicatePromptItem] = useState<Item | null>(null);

    const [dialogFull, setDialogFull] = useState<number>(0);
    const [dialogPcs, setDialogPcs] = useState<number>(0);
    const [dialogBonusFull, setDialogBonusFull] = useState<number>(0);
    const [dialogBonusPcs, setDialogBonusPcs] = useState<number>(0);
    const [dialogRate, setDialogRate] = useState<number>(0);
    const [dialogDiscount, setDialogDiscount] = useState<number>(0);

    const searchInputRef = useRef<HTMLInputElement>(null);
    const fullInputRef = useRef<HTMLInputElement>(null);
    const pcsInputRef = useRef<HTMLInputElement>(null);
    const bFullInputRef = useRef<HTMLInputElement>(null);
    const bPcsInputRef = useRef<HTMLInputElement>(null);
    const rateInputRef = useRef<HTMLInputElement>(null);
    const discountInputRef = useRef<HTMLInputElement>(null);
    const addButtonRef = useRef<HTMLButtonElement>(null);

    const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

    const filteredItems = useMemo(() => {
        const q = itemSearch.trim().toLowerCase();
        
        // Exclude inactive items from registry selection
        const activeItems = items.filter(
            (it) => it.is_active !== false && (it.is_active as any) !== 0 && (it.is_active as any) !== '0'
        );

        if (!q) {
            return [...activeItems].sort((a, b) => a.title.localeCompare(b.title));
        }

        const filtered = activeItems.filter((it) => {
            const title = (it.title || "").toLowerCase();
            const shortName = (it.short_name || "").toLowerCase();
            const category = (it.category || "").toLowerCase();
            const code = (it.code || "").toLowerCase();
            const idStr = String(it.id);

            return (
                title.includes(q) ||
                shortName.includes(q) ||
                category.includes(q) ||
                code.includes(q) ||
                idStr.includes(q)
            );
        });

        const getRank = (it: Item) => {
            const title = (it.title || "").toLowerCase();
            const code = (it.code || "").toLowerCase();
            const idStr = String(it.id);

            // Tier 0: Title starts with search query
            if (title.startsWith(q)) return 0;
            // Tier 1: Any word in title starts with search query
            if (title.split(/\s+/).some(word => word.startsWith(q))) return 1;
            // Tier 2: Code or ID starts with search query
            if (code.startsWith(q) || idStr.startsWith(q)) return 2;
            // Tier 3: Title contains search query anywhere
            if (title.includes(q)) return 3;
            // Tier 4: Other fields match
            return 4;
        };

        return filtered.sort((a, b) => {
            const rankA = getRank(a);
            const rankB = getRank(b);
            if (rankA !== rankB) return rankA - rankB;
            return a.title.localeCompare(b.title);
        });
    }, [items, itemSearch]);

    // Active item for telemetry display (either quantity tray item, duplicate prompt item, or keyboard focused item)
    const activeDisplayItem = selectedItemForQty || duplicatePromptItem || filteredItems[selectedIndex] || null;

    // Reset keyboard selection index when items or open state changes
    useEffect(() => {
        setSelectedIndex(0);
        if (!open) {
            setDuplicatePromptItem(null);
            setSelectedItemForQty(null);
            setEditorMode('add');
            setTargetRowId(null);
        }
    }, [itemSearch, open]);

    // Auto-scroll focused item into view
    useEffect(() => {
        if (itemRefs.current[selectedIndex]) {
            itemRefs.current[selectedIndex]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
    }, [selectedIndex]);

    // Keyboard shortcut to open dialog on F2
    useEffect(() => {
        const handleF2Key = (e: KeyboardEvent) => {
            if (e.key === "F2") {
                e.preventDefault();
                onOpenChange(true);
            }
        };
        window.addEventListener("keydown", handleF2Key);
        return () => window.removeEventListener("keydown", handleF2Key);
    }, [onOpenChange]);

    // Auto-focus quantity input when tray opens
    useEffect(() => {
        if (selectedItemForQty) {
            setTimeout(() => {
                fullInputRef.current?.focus();
                fullInputRef.current?.select();
            }, 50);
        } else if (!duplicatePromptItem) {
            setTimeout(() => {
                searchInputRef.current?.focus();
            }, 50);
        }
    }, [selectedItemForQty, duplicatePromptItem]);

    const getDefaultRateForItem = (item: Item) => {
        let tpVal = toNumber(item.trade_price);
        if (customerCategory && customerCategory !== "1") {
            const priceKey = `pt${customerCategory}` as keyof Item;
            const percentage = toNumber(item[priceKey]);
            if (percentage !== 0) tpVal = Math.round(tpVal * (1 + percentage / 100));
        }
        return tpVal;
    };

    const getMatchingLinesForItem = (item: Item): ExistingLineMatch[] => {
        const packing = Math.max(1, toNumber(item.packing_qty || 1));
        const matches: ExistingLineMatch[] = [];
        currentRows.forEach((r, idx) => {
            if (Number(r.item_id) === Number(item.id)) {
                matches.push({
                    rowId: r.id,
                    lineNumber: idx + 1,
                    full: toNumber(r.full),
                    pcs: toNumber(r.pcs),
                    bonus_full: toNumber(r.bonus_full),
                    bonus_pcs: toNumber(r.bonus_pcs),
                    rate: toNumber(r.rate),
                    discPercent: toNumber(r.discPercent),
                    packingQty: packing,
                });
            }
        });
        return matches;
    };

    const openAddModeForItem = (item: Item) => {
        setDuplicatePromptItem(null);
        setEditorMode('add');
        setTargetRowId(null);
        setSelectedItemForQty(item);
        setDialogFull(0);
        setDialogPcs(0);
        setDialogBonusFull(0);
        setDialogBonusPcs(0);
        setDialogRate(getDefaultRateForItem(item));
        setDialogDiscount(toNumber(item.discount || 0));
    };

    const openEditModeForItem = (item: Item, rowId: number) => {
        const existing = currentRows.find(r => r.id === rowId) || currentRows.find(r => Number(r.item_id) === Number(item.id));
        if (!existing) {
            openAddModeForItem(item);
            return;
        }
        setDuplicatePromptItem(null);
        setEditorMode('edit');
        setTargetRowId(existing.id);
        setSelectedItemForQty(item);
        setDialogFull(toNumber(existing.full));
        setDialogPcs(toNumber(existing.pcs));
        setDialogBonusFull(toNumber(existing.bonus_full));
        setDialogBonusPcs(toNumber(existing.bonus_pcs));
        setDialogRate(toNumber(existing.rate));
        setDialogDiscount(toNumber(existing.discPercent));
    };

    const handleItemClick = (item: Item) => {
        const matchingRows = currentRows.filter(r => Number(r.item_id) === Number(item.id));
        if (matchingRows.length > 0) {
            setSelectedItemForQty(null);
            setDuplicatePromptItem(item);
            return;
        }
        openAddModeForItem(item);
    };

    const handleCommit = () => {
        if (!selectedItemForQty) return;
        const itemToCommit = selectedItemForQty;
        const modeToCommit = editorMode;
        const rowIdToCommit = targetRowId;

        setSelectedItemForQty(null);
        setDuplicatePromptItem(null);
        setEditorMode('add');
        setTargetRowId(null);

        onAddUpdate(
            itemToCommit,
            {
                full: dialogFull,
                pcs: dialogPcs,
                bonus_full: dialogBonusFull,
                bonus_pcs: dialogBonusPcs,
                rate: dialogRate,
                discPercent: dialogDiscount
            },
            {
                mode: modeToCommit,
                targetRowId: rowIdToCommit
            }
        );

        setItemSearch("");
        setTimeout(() => {
            searchInputRef.current?.focus();
        }, 50);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (duplicatePromptItem) {
            if (e.key === 'Escape') {
                e.preventDefault();
                setDuplicatePromptItem(null);
                setTimeout(() => searchInputRef.current?.focus(), 50);
            }
            return;
        }

        if (selectedItemForQty) {
            if (e.key === 'Escape') {
                e.preventDefault();
                setSelectedItemForQty(null);
                setEditorMode('add');
                setTargetRowId(null);
                setTimeout(() => searchInputRef.current?.focus(), 50);
            }
            return;
        }

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setSelectedIndex(prev => (prev < filteredItems.length - 1 ? prev + 1 : prev));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setSelectedIndex(prev => (prev > 0 ? prev - 1 : 0));
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (filteredItems.length > 0 && selectedIndex >= 0 && selectedIndex < filteredItems.length) {
                handleItemClick(filteredItems[selectedIndex]);
            }
        } else if (e.key === 'Escape') {
            e.preventDefault();
            onOpenChange(false);
        }
    };

    // Quantity Input Keyboard Traversal Handlers (Tab, Shift+Tab, Enter, Escape)
    const hasLoosePcs = toNumber(selectedItemForQty?.packing_qty || 1) > 1;

    const handleFullKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleCommit();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            setSelectedItemForQty(null);
            setTimeout(() => searchInputRef.current?.focus(), 50);
        } else if (e.key === 'Tab') {
            e.preventDefault();
            if (e.shiftKey) {
                addButtonRef.current?.focus();
            } else {
                if (hasLoosePcs && pcsInputRef.current) {
                    pcsInputRef.current.focus();
                    pcsInputRef.current.select();
                } else if (rateInputRef.current) {
                    rateInputRef.current.focus();
                    rateInputRef.current.select();
                }
            }
        }
    };

    const handlePcsKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleCommit();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            setSelectedItemForQty(null);
            setTimeout(() => searchInputRef.current?.focus(), 50);
        } else if (e.key === 'Tab') {
            e.preventDefault();
            if (e.shiftKey) {
                fullInputRef.current?.focus();
                fullInputRef.current?.select();
            } else {
                if (rateInputRef.current) {
                    rateInputRef.current.focus();
                    rateInputRef.current.select();
                }
            }
        }
    };

    const handleBFullKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleCommit();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            setSelectedItemForQty(null);
            setTimeout(() => searchInputRef.current?.focus(), 50);
        } else if (e.key === 'Tab') {
            e.preventDefault();
            if (e.shiftKey) {
                if (hasLoosePcs && pcsInputRef.current) {
                    pcsInputRef.current.focus();
                    pcsInputRef.current.select();
                } else {
                    fullInputRef.current?.focus();
                    fullInputRef.current?.select();
                }
            } else {
                if (hasLoosePcs && bPcsInputRef.current) {
                    bPcsInputRef.current.focus();
                    bPcsInputRef.current.select();
                } else if (rateInputRef.current) {
                    rateInputRef.current.focus();
                    rateInputRef.current.select();
                }
            }
        }
    };

    const handleBPcsKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleCommit();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            setSelectedItemForQty(null);
            setTimeout(() => searchInputRef.current?.focus(), 50);
        } else if (e.key === 'Tab') {
            e.preventDefault();
            if (e.shiftKey) {
                bFullInputRef.current?.focus();
                bFullInputRef.current?.select();
            } else {
                rateInputRef.current?.focus();
                rateInputRef.current?.select();
            }
        }
    };

    const handleRateKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleCommit();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            setSelectedItemForQty(null);
            setTimeout(() => searchInputRef.current?.focus(), 50);
        } else if (e.key === 'Tab') {
            e.preventDefault();
            if (e.shiftKey) {
                if (hasLoosePcs && pcsInputRef.current) {
                    pcsInputRef.current.focus();
                    pcsInputRef.current.select();
                } else {
                    fullInputRef.current?.focus();
                    fullInputRef.current?.select();
                }
            } else {
                discountInputRef.current?.focus();
                discountInputRef.current?.select();
            }
        }
    };

    const handleDiscountKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleCommit();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            setSelectedItemForQty(null);
            setTimeout(() => searchInputRef.current?.focus(), 50);
        } else if (e.key === 'Tab') {
            e.preventDefault();
            if (e.shiftKey) {
                rateInputRef.current?.focus();
                rateInputRef.current?.select();
            } else {
                addButtonRef.current?.focus();
            }
        }
    };

    const handleAddButtonKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleCommit();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            setSelectedItemForQty(null);
            setTimeout(() => searchInputRef.current?.focus(), 50);
        } else if (e.key === 'Tab') {
            e.preventDefault();
            if (e.shiftKey) {
                discountInputRef.current?.focus();
                discountInputRef.current?.select();
            } else {
                fullInputRef.current?.focus();
                fullInputRef.current?.select();
            }
        }
    };

    return (
        <TooltipProvider>
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent
                    onKeyDown={handleKeyDown}
                    className={`w-full max-w-full h-full h-[100dvh] max-h-[100dvh] top-0 left-0 translate-x-0 translate-y-0 rounded-none sm:top-[50%] sm:left-[50%] sm:translate-x-[-50%] sm:translate-y-[-50%] sm:h-[90vh] sm:max-h-[90vh] sm:rounded-2xl sm:max-w-none p-0 gap-0 overflow-hidden bg-white dark:bg-zinc-950 border-none shadow-2xl flex flex-col transition-all duration-300 ${
                        selectedItemForQty ? 'md:max-w-7xl md:w-[1280px]' : 'md:max-w-5xl md:w-[980px]'
                    }`}
                >
                    {/* Header with Title & Search Inline */}
                    <div className={`px-6 py-3.5 pr-16 ${ACCENT_GRADIENT} text-white shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-4 relative border-b border-orange-600/30`}>
                        <div>
                            <DialogTitle className="text-lg font-black uppercase tracking-widest flex items-center gap-2.5">
                                <Box className="w-5 h-5" /> Item Registry
                            </DialogTitle>
                            <DialogDescription className="text-orange-100/80 font-bold uppercase text-[9px] tracking-widest mt-0.5">
                                Select an active SKU to assign to row sequence
                            </DialogDescription>
                        </div>

                        <div className="relative group w-full md:w-96">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/60 group-focus-within:text-white transition-colors" size={16} />
                            <Input
                                ref={searchInputRef}
                                placeholder="Search by Title, ID, Code, or Category..."
                                value={itemSearch}
                                onChange={(e) => {
                                    setItemSearch(e.target.value);
                                    setSelectedIndex(0);
                                }}
                                className="pl-9 pr-8 h-9 bg-white/10 border-white/30 text-white placeholder:text-white/70 focus:ring-0 focus:bg-white/25 transition-all rounded-xl border font-bold text-xs"
                                autoFocus
                            />
                            {itemSearch && (
                                <button
                                    onClick={() => setItemSearch("")}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/70 hover:text-white"
                                >
                                    <X size={14} />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Main Content Split (Left Table + Right Side Telemetry Panel) */}
                    <div className="flex-1 flex overflow-hidden min-h-0 relative bg-zinc-50 dark:bg-zinc-950">
                        
                        {/* Left Column: Items Table */}
                        <div className="flex-1 min-w-0 flex flex-col relative border-r border-zinc-200 dark:border-zinc-800">
                            {/* Table Header */}
                            <div className="hidden md:grid grid-cols-12 bg-zinc-100 dark:bg-zinc-900 px-6 py-2.5 sticky top-0 z-10 border-b border-zinc-200 dark:border-zinc-800 shadow-xs text-[9px] font-black uppercase tracking-wider text-zinc-700">
                                <div className="col-span-1">Code</div>
                                <div className="col-span-4">Registry Title</div>
                                <div className="col-span-2 text-center">Trade Price</div>
                                <div className="col-span-2 text-center text-orange-500 font-black">Active Rate</div>
                                <div className="col-span-1 text-center font-mono">Retail</div>
                                <div className="col-span-2 text-right">System Inventory</div>
                            </div>

                            {/* Table Body Rows */}
                            <div className={`flex-1 overflow-y-auto custom-scrollbar divide-y divide-zinc-100 dark:divide-zinc-800/60 ${selectedItemForQty ? 'pb-44 sm:pb-24' : ''}`}>
                                {filteredItems.length > 0 ? filteredItems.map((item, idx) => {
                                    const stock = toNumber(item.total_stock_pcs);
                                    const packing = toNumber(item.packing_qty || 1);
                                    const isNeg = stock < 0;
                                    const absStock = Math.abs(stock);
                                    const full = (isNeg ? -1 : 1) * Math.floor(absStock / packing);
                                    const pcs = (isNeg ? -1 : 1) * (absStock % packing);
                                    const matchingLines = getMatchingLinesForItem(item);
                                    const isSelected = matchingLines.length > 0;
                                    const isFocused = idx === selectedIndex;
                                    const totalAddedUsage = matchingLines.reduce(
                                        (acc, m) => acc + ((m.full + m.bonus_full) * packing) + m.pcs + m.bonus_pcs,
                                        0
                                    );
                                    const hasNegEnteredQty = matchingLines.some(
                                        (m) => m.full < 0 || m.pcs < 0 || m.bonus_full < 0 || m.bonus_pcs < 0
                                    );
                                    const effectiveStock = stock + (originalUsageByItem?.[Number(item.id)] ?? 0);
                                    const isSelectedRedAlert = isSelected && (effectiveStock < 0 || totalAddedUsage > effectiveStock || hasNegEnteredQty);

                                    let tpVal = toNumber(item.trade_price);
                                    if (customerCategory && customerCategory !== "1") {
                                        const p = toNumber(item[`pt${customerCategory}` as keyof Item]);
                                        if (p !== 0) tpVal = Math.round(tpVal * (1 + p / 100));
                                    }

                                    return (
                                        <React.Fragment key={item.id}>
                                            <button
                                                ref={el => { itemRefs.current[idx] = el; }}
                                                onClick={() => handleItemClick(item)}
                                                onMouseEnter={() => setSelectedIndex(idx)}
                                                className={`w-full text-left transition-all px-4 py-2.5 group border-l-4 ${
                                                    isSelectedRedAlert
                                                        ? "bg-rose-50/90 dark:bg-rose-950/40 border-rose-500 dark:border-rose-500"
                                                        : isSelected
                                                            ? "bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-500 dark:border-emerald-500"
                                                            : isFocused
                                                                ? "bg-orange-100/80 dark:bg-orange-950/40 border-orange-400 ring-1 ring-orange-400/50"
                                                                : "bg-transparent hover:bg-zinc-100/60 dark:hover:bg-zinc-800/40 border-transparent hover:border-orange-300"
                                                }`}
                                            >
                                                <div className="hidden md:grid grid-cols-12 items-center py-0.5">
                                                    <div className="col-span-1 pl-1">
                                                        <span className={`font-mono font-black text-xs ${isSelectedRedAlert ? 'text-rose-700 dark:text-rose-400' : isSelected ? 'text-emerald-700 dark:text-emerald-400' : isFocused ? 'text-orange-600' : 'text-zinc-700'}`}>
                                                            #{String(item.id).padStart(4, '0')}
                                                        </span>
                                                    </div>
                                                    <div className="col-span-4 flex items-center gap-2 pr-2">
                                                        <div className="flex flex-col min-w-0">
                                                            <span className={`font-black uppercase tracking-tight truncate text-xs ${
                                                                isSelectedRedAlert ? 'text-rose-700 dark:text-rose-400' : isSelected ? 'text-emerald-800 dark:text-emerald-300' : isFocused ? 'text-orange-600' : 'text-zinc-800 dark:text-zinc-100'
                                                            }`}>
                                                                {item.title}
                                                            </span>
                                                        </div>
                                                        {isSelected && (
                                                            <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider shrink-0 border ${
                                                                isSelectedRedAlert
                                                                    ? "bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700"
                                                                    : "bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700"
                                                            }`}>
                                                                {isSelectedRedAlert ? (
                                                                    <AlertTriangle className="w-2.5 h-2.5 text-rose-600 dark:text-rose-400 stroke-[3]" />
                                                                ) : (
                                                                    <Check className="w-2.5 h-2.5 text-emerald-600 dark:text-emerald-400 stroke-[3]" />
                                                                )}
                                                                {matchingLines.length > 1 ? `Added (${matchingLines.length})` : "Added"}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="col-span-2 text-center">
                                                        <div className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                                                            <span className="text-[9px] text-zinc-700 mr-1">Rs</span>
                                                            {formatAmount(toNumber(item.trade_price))}
                                                        </div>
                                                    </div>
                                                    <div className="col-span-2 flex justify-center">
                                                        <div className="px-3 py-1 rounded-md border border-orange-200 dark:border-orange-500/20 bg-orange-50/50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 font-black italic shadow-xs text-xs">
                                                            <span className="text-[9px] opacity-70 not-italic mr-0.5">Rs</span>{formatAmount(tpVal)}
                                                        </div>
                                                    </div>
                                                    <div className="col-span-1 text-center font-mono text-xs font-semibold text-zinc-700 dark:text-zinc-400">
                                                        {toNumber(item.retail).toFixed(0)}
                                                    </div>
                                                    <div className="col-span-2 text-right pr-2">
                                                        <div className={cn(
                                                            "font-mono text-xs font-black inline-flex items-center justify-end gap-1.5",
                                                            stock > 0
                                                                ? "text-emerald-600 dark:text-emerald-400"
                                                                : stock < 0
                                                                    ? "text-rose-600 dark:text-rose-400"
                                                                    : "text-zinc-500 dark:text-zinc-400"
                                                        )}>
                                                            <span>{packing > 1 ? `${full}F / ${pcs}P` : `${stock} Units`}</span>
                                                            {stock < 0 && (
                                                                <span className="px-1 py-0.5 rounded text-[8px] bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300 font-black tracking-tight uppercase border border-rose-300 dark:border-rose-800">
                                                                    Deficit
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Mobile View Item */}
                                                <div className="md:hidden flex justify-between items-center">
                                                    <div className="flex flex-col">
                                                        <div className="flex items-center gap-2">
                                                            <span className={`font-black uppercase tracking-tight text-sm ${isSelectedRedAlert ? 'text-rose-700 dark:text-rose-400' : isSelected ? 'text-emerald-700' : isFocused ? 'text-orange-600' : 'text-zinc-800 dark:text-zinc-100'}`}>{item.title}</span>
                                                            {isSelected && (
                                                                <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase ${isSelectedRedAlert ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                                                    {isSelectedRedAlert ? <AlertTriangle className="w-2.5 h-2.5 stroke-[3]" /> : <Check className="w-2.5 h-2.5 stroke-[3]" />} {matchingLines.length > 1 ? `Added (${matchingLines.length})` : "Added"}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="text-[10px] text-zinc-500 dark:text-zinc-400 flex flex-wrap items-center gap-x-1 gap-y-0.5 mt-0.5">
                                                            <span>#{item.id} |</span>
                                                            <span>Active Rate: <span className="font-bold text-orange-600 dark:text-orange-400">Rs {formatAmount(tpVal)}</span> |</span>
                                                            <span>Trade Price: <span className="font-bold text-zinc-700 dark:text-zinc-300">Rs {formatAmount(toNumber(item.trade_price))}</span> |</span>
                                                            <span>Stock: <span className={stock > 0 ? "font-bold text-emerald-600 dark:text-emerald-400" : stock < 0 ? "font-bold text-rose-600 dark:text-rose-400" : "font-bold text-zinc-500"}>{packing > 1 ? `${full}F / ${pcs}P` : `${stock} Units`} {stock < 0 ? '(Deficit)' : ''}</span></span>
                                                        </div>
                                                    </div>
                                                    <div className={`h-7 w-7 rounded-full flex items-center justify-center border-2 ${isSelectedRedAlert ? 'bg-rose-600 border-rose-600 text-white' : isSelected ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-zinc-200 text-zinc-300'}`}>
                                                        {isSelectedRedAlert ? <AlertTriangle size={13} /> : isSelected ? <Check size={14} /> : <Plus size={14} />}
                                                    </div>
                                                </div>
                                            </button>

                                            {duplicatePromptItem?.id === item.id && (
                                                <DuplicateItemActionPopover
                                                    itemTitle={item.title}
                                                    itemId={item.id}
                                                    packingQty={packing}
                                                    matchingLines={matchingLines}
                                                    onAddNewLine={() => openAddModeForItem(item)}
                                                    onEditLine={(rowId) => openEditModeForItem(item, rowId)}
                                                    onCancel={() => {
                                                        setDuplicatePromptItem(null);
                                                        setTimeout(() => searchInputRef.current?.focus(), 50);
                                                    }}
                                                />
                                            )}
                                        </React.Fragment>
                                    );
                                }) : (
                                    <div className="p-12 text-center flex flex-col items-center gap-3">
                                        <PackageSearch className="w-12 h-12 text-zinc-200 dark:text-zinc-700" />
                                        <div className="text-sm font-black text-zinc-400 uppercase tracking-widest">No Matches Found</div>
                                    </div>
                                )}
                            </div>

                            {/* Bottom Sync Configuration Tray (Scoped strictly to the Left Column) */}
                            <AnimatePresence>
                                {selectedItemForQty && (() => {
                                    const dialogPurchasePrice =
                                        toNumber(selectedItemForQty.last_purchase_rate) > 0
                                            ? toNumber(selectedItemForQty.last_purchase_rate)
                                            : toNumber(selectedItemForQty.trade_price);
                                    const effectiveDialogRate = toNumber(dialogRate) * (1 - toNumber(dialogDiscount) / 100);
                                    const isDialogLoss = dialogPurchasePrice > 0 && effectiveDialogRate <= dialogPurchasePrice + 0.0001;
                                    const isDialogNegQty =
                                        dialogFull < 0 || dialogPcs < 0 || dialogBonusFull < 0 || dialogBonusPcs < 0;

                                    return (
                                    <motion.div
                                        initial={{ y: "100%", opacity: 0 }}
                                        animate={{ y: 0, opacity: 1 }}
                                        exit={{ y: "100%", opacity: 0 }}
                                        className={`absolute inset-x-0 bottom-0 p-3 sm:py-3.5 sm:px-6 bg-white/98 dark:bg-zinc-950/98 backdrop-blur-xl border-t-2 ${
                                            isDialogLoss || isDialogNegQty ? 'border-rose-500' : 'border-orange-500'
                                        } shadow-[0_-20px_50px_rgba(0,0,0,0.25)] flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-4 z-[100]`}
                                    >
                                        <div className="flex items-center justify-between w-full md:w-auto min-w-0 md:max-w-[280px]">
                                            <div className="flex flex-col min-w-0">
                                                <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                                                    {editorMode === 'edit' ? (
                                                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-orange-100 dark:bg-orange-950/70 text-orange-700 dark:text-orange-300 border border-orange-300 dark:border-orange-800 text-[9px] font-black uppercase tracking-wider shrink-0">
                                                            <Pencil size={9} />
                                                            Editing Line #{(() => {
                                                                const validRows = currentRows.filter(r => r.item_id !== null);
                                                                const idx = validRows.findIndex(r => r.id === targetRowId);
                                                                return idx >= 0 ? idx + 1 : 1;
                                                            })()}
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 text-[9px] font-black uppercase tracking-wider shrink-0">
                                                            <Plus size={9} />
                                                            New Line
                                                        </span>
                                                    )}
                                                    {isDialogLoss && (
                                                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800 text-[9px] font-black uppercase tracking-wider shrink-0">
                                                            <AlertTriangle size={9} />
                                                            At Loss (Cost Rs {formatAmount(dialogPurchasePrice)})
                                                        </span>
                                                    )}
                                                </div>
                                                <h3 className={`text-sm sm:text-lg font-black truncate leading-tight uppercase tracking-tight italic ${
                                                    isDialogNegQty || toNumber(selectedItemForQty.total_stock_pcs) < 0
                                                        ? 'text-rose-600 dark:text-rose-400'
                                                        : 'text-zinc-900 dark:text-white'
                                                }`}>
                                                    {selectedItemForQty.title}
                                                </h3>
                                                <div className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono sm:hidden truncate">
                                                    Cost: Rs {formatAmount(dialogPurchasePrice)} | Rate: Rs {dialogRate}
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSelectedItemForQty(null);
                                                    setTargetRowId(null);
                                                    setEditorMode('add');
                                                }}
                                                className="md:hidden p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors shrink-0"
                                                title="Close input panel"
                                            >
                                                <X size={18} />
                                            </button>
                                        </div>

                                        <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2 sm:gap-2.5 w-full md:w-auto">
                                            {/* Inputs row */}
                                            <div className="flex items-end gap-1.5 sm:gap-2.5 overflow-x-auto no-scrollbar py-0.5 w-full sm:w-auto">
                                                <div className="flex flex-col gap-1 items-center flex-1 min-w-[58px] sm:flex-initial">
                                                    <span className="text-[8px] font-black text-zinc-700 dark:text-zinc-300 uppercase tracking-wider truncate w-full text-center">Full Units</span>
                                                    <Input
                                                        ref={fullInputRef}
                                                        type="number"
                                                        value={dialogFull || ""}
                                                        onChange={e => setDialogFull(toNumber(e.target.value))}
                                                        onKeyDown={handleFullKeyDown}
                                                        className={`w-full sm:w-24 h-9 sm:h-10 text-center text-sm sm:text-base font-black rounded-lg focus:ring-2 transition-all font-mono px-1 ${
                                                            dialogFull < 0
                                                                ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-600 focus:ring-rose-500'
                                                                : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 focus:ring-orange-500'
                                                        }`}
                                                    />
                                                </div>

                                                {toNumber(selectedItemForQty.packing_qty || 1) > 1 && (
                                                    <div className="flex flex-col gap-1 items-center flex-1 min-w-[58px] sm:flex-initial animate-in fade-in slide-in-from-bottom-2">
                                                        <span className="text-[8px] font-black text-zinc-700 dark:text-zinc-300 uppercase tracking-wider truncate w-full text-center">Loose Pcs</span>
                                                        <Input
                                                            ref={pcsInputRef}
                                                            type="number"
                                                            value={dialogPcs || ""}
                                                            onChange={e => setDialogPcs(toNumber(e.target.value))}
                                                            onKeyDown={handlePcsKeyDown}
                                                            className={`w-full sm:w-24 h-9 sm:h-10 text-center text-sm sm:text-base font-black rounded-lg focus:ring-2 transition-all font-mono px-1 ${
                                                                dialogPcs < 0
                                                                    ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-600 focus:ring-rose-500'
                                                                    : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 focus:ring-orange-500'
                                                            }`}
                                                        />
                                                    </div>
                                                )}

                                                <div className="flex flex-col gap-1 items-center flex-1 min-w-[58px] sm:flex-initial">
                                                    <span className="text-[8px] font-black text-zinc-700 dark:text-zinc-300 uppercase tracking-wider truncate w-full text-center">B. Full</span>
                                                    <Input
                                                        ref={bFullInputRef}
                                                        type="number"
                                                        value={dialogBonusFull || ""}
                                                        onChange={e => setDialogBonusFull(toNumber(e.target.value))}
                                                        onKeyDown={handleBFullKeyDown}
                                                        className={`w-full sm:w-24 h-9 sm:h-10 text-center text-sm sm:text-base font-black rounded-lg transition-all font-mono px-1 ${
                                                            dialogBonusFull < 0
                                                                ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-600 focus:ring-rose-500'
                                                                : 'border-zinc-200 dark:border-zinc-800 bg-amber-500/5 dark:bg-amber-500/10 text-amber-600 focus:ring-amber-500'
                                                        }`}
                                                    />
                                                </div>

                                                {toNumber(selectedItemForQty.packing_qty || 1) > 1 && (
                                                    <div className="flex flex-col gap-1 items-center flex-1 min-w-[58px] sm:flex-initial animate-in fade-in slide-in-from-bottom-2">
                                                        <span className="text-[8px] font-black text-zinc-700 dark:text-zinc-300 uppercase tracking-wider truncate w-full text-center">B. PCS</span>
                                                        <Input
                                                            ref={bPcsInputRef}
                                                            type="number"
                                                            value={dialogBonusPcs || ""}
                                                            onChange={e => setDialogBonusPcs(toNumber(e.target.value))}
                                                            onKeyDown={handleBPcsKeyDown}
                                                            className={`w-full sm:w-24 h-9 sm:h-10 text-center text-sm sm:text-base font-black rounded-lg transition-all font-mono px-1 ${
                                                                dialogBonusPcs < 0
                                                                    ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-600 focus:ring-rose-500'
                                                                    : 'border-zinc-200 dark:border-zinc-800 bg-amber-500/5 dark:bg-amber-500/10 text-amber-600 focus:ring-amber-500'
                                                            }`}
                                                        />
                                                    </div>
                                                )}

                                                <div className="flex flex-col gap-1 items-center flex-1 min-w-[58px] sm:flex-initial">
                                                    <span className={`text-[8px] font-black uppercase tracking-wider truncate w-full text-center ${
                                                        isDialogLoss ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-700 dark:text-zinc-300'
                                                    }`}>
                                                        {isDialogLoss ? 'Rate (Loss!)' : 'Rate (Rs)'}
                                                    </span>
                                                    <Input
                                                        ref={rateInputRef}
                                                        type="number"
                                                        step="any"
                                                        value={dialogRate || ""}
                                                        onChange={e => setDialogRate(toNumber(e.target.value))}
                                                        onKeyDown={handleRateKeyDown}
                                                        className={`w-full sm:w-24 h-9 sm:h-10 text-center text-sm sm:text-base font-black rounded-lg transition-all font-mono px-1 ${
                                                            isDialogLoss
                                                                ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 focus:ring-rose-500'
                                                                : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-orange-600 focus:ring-orange-500'
                                                        }`}
                                                    />
                                                </div>

                                                <div className="flex flex-col gap-1 items-center flex-1 min-w-[50px] sm:flex-initial">
                                                    <span className="text-[8px] font-black text-zinc-700 dark:text-zinc-300 uppercase tracking-wider truncate w-full text-center">Disc (%)</span>
                                                    <Input
                                                        ref={discountInputRef}
                                                        type="number"
                                                        value={dialogDiscount || ""}
                                                        onChange={e => setDialogDiscount(toNumber(e.target.value))}
                                                        onKeyDown={handleDiscountKeyDown}
                                                        className="w-full sm:w-20 h-9 sm:h-10 text-center text-sm sm:text-base font-black rounded-lg border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-orange-600 focus:ring-orange-500 transition-all font-mono px-1"
                                                    />
                                                </div>
                                            </div>

                                            {/* Add / Update button - full width on mobile, inline on desktop */}
                                            <Button
                                                ref={addButtonRef}
                                                onClick={handleCommit}
                                                onKeyDown={handleAddButtonKeyDown}
                                                className="w-full sm:w-auto h-10 px-6 bg-orange-600 hover:bg-orange-700 text-white font-black text-xs uppercase tracking-widest rounded-lg shadow-xl shadow-orange-500/20 active:scale-95 transition-all shrink-0 flex items-center justify-center gap-1.5"
                                            >
                                                {editorMode === 'edit' ? (
                                                    <>
                                                        <Pencil size={15} className="stroke-[2.5]" />
                                                        Update Line
                                                    </>
                                                ) : (
                                                    <>
                                                        <Plus size={16} className="stroke-[3]" />
                                                        Add Item
                                                    </>
                                                )}
                                            </Button>
                                        </div>
                                    </motion.div>
                                    );
                                })()}
                            </AnimatePresence>
                        </div>

                        {/* Right Column: Item Telemetry & Diagnostic Info Panel (Only displayed when item is selected for qty) */}
                        {selectedItemForQty && (
                            <div className="hidden lg:flex w-96 shrink-0 flex-col bg-white dark:bg-zinc-900 overflow-y-auto custom-scrollbar border-l border-zinc-200 dark:border-zinc-800 animate-in slide-in-from-right-2 duration-200">
                                <div className="flex flex-col h-full divide-y divide-zinc-100 dark:divide-zinc-800">
                                    {/* 1. Header Identity */}
                               

                                    {/* 2. Inventory Status */}
                                    <div className="p-4 space-y-3">
                                       
                                        {(() => {
                                            const packing = toNumber(selectedItemForQty.packing_qty) || 1;
                                            const totalStock = toNumber(selectedItemForQty.total_stock_pcs);
                                            const isNeg = totalStock < 0;
                                            const absStock = Math.abs(totalStock);
                                            const fullCtn = (isNeg ? -1 : 1) * Math.floor(absStock / packing);
                                            const loosePcs = (isNeg ? -1 : 1) * (absStock % packing);

                                            return (
                                                <div className="bg-zinc-50 dark:bg-zinc-950 rounded-xl border border-zinc-100 dark:border-zinc-800/80 p-3 space-y-2">
                                                    <div className="grid grid-cols-2 gap-2">
                                                        <div className="flex flex-col">
                                                            <span className={cn("text-xs font-black", totalStock < 0 ? "text-rose-600 dark:text-rose-400" : "text-zinc-800 dark:text-zinc-200")}>{fullCtn} Full</span>
                                                            <span className="text-[8px] font-bold text-zinc-500 uppercase">Full Cartons</span>
                                                        </div>
                                                        <div className="flex flex-col">
                                                            <span className={cn("text-xs font-black", totalStock < 0 ? "text-rose-600 dark:text-rose-400" : "text-zinc-800 dark:text-zinc-200")}>{loosePcs} PCS</span>
                                                            <span className="text-[8px] font-bold text-zinc-500 uppercase">Loose Pieces</span>
                                                        </div>
                                                    </div>

                                                    {totalStock < 0 && (
                                                        <div className="mt-2 p-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-[10px] text-rose-700 dark:text-rose-300 font-medium flex items-center gap-1.5">
                                                            <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                                                            <span>Physical Stock Deficit: System inventory is negative ({totalStock} Pcs). A purchase bill or inventory adjustment is pending.</span>
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })()}
                                    </div>

                                    {/* 3. Pricing Tiers Matrix */}
                                    <div className="p-4 space-y-3">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[10px] font-black uppercase tracking-wider text-zinc-700">Pricing T.P Matrix</span>
                                            {customerCategory && (
                                                <span className="text-[9px] font-bold text-orange-500 bg-orange-500/10 px-1.5 py-0.5 rounded uppercase">
                                                    Cat: Tier {customerCategory}
                                                </span>
                                            )}
                                        </div>
                                        <div className="grid grid-cols-2 gap-2">
                                            {[1, 2, 3, 4, 5, 6, 7].map((num) => {
                                                const tradePrice = toNumber(selectedItemForQty.trade_price);
                                                let percentage = 0;
                                                let calculatedPrice = tradePrice;
                                                let label = num === 1 ? "Base TP" : `T.P ${num}`;

                                                if (num !== 1) {
                                                    const priceKey = `pt${num}` as keyof Item;
                                                    percentage = toNumber(selectedItemForQty[priceKey]);
                                                    calculatedPrice = Math.round(tradePrice * (1 + percentage / 100));
                                                }

                                                const isActive = String(num) === (customerCategory || "1");

                                                if (num !== 1 && percentage === 0 && !isActive) return null;

                                                return (
                                                    <div
                                                        key={num}
                                                        className={cn(
                                                            "p-2.5 rounded-lg border flex items-center justify-between transition-all",
                                                            isActive
                                                                ? "bg-orange-500 text-white border-orange-500 shadow-md font-bold"
                                                                : "bg-zinc-50 dark:bg-zinc-950 border-zinc-200/60 dark:border-zinc-800"
                                                        )}
                                                    >
                                                        <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">
                                                            {label}
                                                        </span>
                                                        <div className="text-xs font-black font-mono">
                                                            <span className="text-[9px] opacity-70 mr-0.5">Rs</span>
                                                            {calculatedPrice.toLocaleString()}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* 4. Active Scheme Alert */}
                                    {(selectedItemForQty.scheme || selectedItemForQty.scheme2) && (
                                        <div className="p-4">
                                            <div className="flex items-center gap-2.5 bg-rose-500/10 border border-rose-500/20 p-3 rounded-xl text-rose-700 dark:text-rose-300">
                                                <Info className="w-4 h-4 text-rose-500 shrink-0" />
                                                <div className="flex flex-col text-xs font-bold min-w-0">
                                                    <span className="text-[8px] uppercase font-black text-rose-500 tracking-wider">Active Market Scheme</span>
                                                    <span className="truncate">{selectedItemForQty.scheme || selectedItemForQty.scheme2}</span>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* 5. PRICING & COST ANALYSIS (Trade, Retail & Average Rates) */}
                                    <div className="p-4 space-y-3">
                                        <div className="flex items-center gap-2">
                                            <Banknote className="w-4 h-4 text-purple-500" />
                                            <span className="text-[10px] font-black uppercase tracking-wider text-zinc-700">Pricing & Cost Breakdown</span>
                                        </div>
                                        <div className="space-y-2 bg-zinc-50 dark:bg-zinc-950 p-3 rounded-xl border border-zinc-100 dark:border-zinc-800/80">
                                            <div className="flex items-center justify-between text-xs">
                                                <span className="text-[9px] font-bold uppercase text-zinc-700">Trade Price</span>
                                                <span className="font-mono font-bold text-purple-600 dark:text-purple-400">Rs {toNumber(selectedItemForQty.trade_price).toLocaleString()}</span>
                                            </div>
                                            <div className="flex items-center justify-between text-xs pt-1 border-t border-zinc-200/50 dark:border-zinc-800">
                                                <span className="text-[9px] font-bold uppercase text-zinc-700">Retail MSRP</span>
                                                <span className="font-mono font-bold text-orange-600 dark:text-orange-400">Rs {toNumber(selectedItemForQty.retail).toLocaleString()}</span>
                                            </div>
                                            <div className="flex items-center justify-between text-xs pt-1 border-t border-zinc-200/50 dark:border-zinc-800">
                                                <span className="text-[9px] font-bold uppercase text-zinc-700">Avg Purchase Rate</span>
                                                {selectedItemForQty.has_purchases && toNumber(selectedItemForQty.avg_purchase_rate) > 0 ? (
                                                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                                                        Rs {toNumber(selectedItemForQty.avg_purchase_rate).toLocaleString()}
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                                                        New Item - No Purchase
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex items-center justify-between text-xs pt-1 border-t border-zinc-200/50 dark:border-zinc-800">
                                                <span className="text-[9px] font-bold uppercase text-zinc-700">Avg Sales Rate</span>
                                                {selectedItemForQty.has_sales && toNumber(selectedItemForQty.avg_sale_rate) > 0 ? (
                                                    <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                                                        Rs {toNumber(selectedItemForQty.avg_sale_rate).toLocaleString()}
                                                    </span>
                                                ) : (
                                                    <span className="text-[9px] font-medium text-zinc-400 dark:text-zinc-500 italic">
                                                        No Sales History
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* 6. LAST PURCHASE HISTORY SNAPSHOT */}
                                    <div className="p-4 space-y-3">
                                        <div className="flex items-center gap-2">
                                            <CalendarDays className="w-4 h-4 text-orange-500" />
                                            <span className="text-[10px] font-black uppercase tracking-wider text-zinc-700">Last Purchase History</span>
                                        </div>
                                        <div className="bg-zinc-50 dark:bg-zinc-950 p-3 rounded-xl border border-zinc-100 dark:border-zinc-800/80 space-y-2.5">
                                            <div className="flex items-center justify-between text-xs">
                                                <span className="text-[9px] font-bold uppercase text-zinc-700">Purchase Date</span>
                                                <span className="font-bold text-zinc-800 dark:text-zinc-200">
                                                    {selectedItemForQty.has_purchases || selectedItemForQty.last_purchase_date
                                                        ? formatDate(selectedItemForQty.last_purchase_date)
                                                        : 'New Item - No Purchase'}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between text-xs pt-1 border-t border-zinc-200/50 dark:border-zinc-800">
                                                <span className="text-[9px] font-bold uppercase text-zinc-700">Last Rate</span>
                                                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                                                    Rs {toNumber(selectedItemForQty.last_purchase_rate || 0).toLocaleString()}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between text-xs pt-1 border-t border-zinc-200/50 dark:border-zinc-800">
                                                <span className="text-[9px] font-bold uppercase text-zinc-700">Batch Qty</span>
                                                <span className="font-bold text-zinc-700 dark:text-zinc-300">
                                                    {selectedItemForQty.last_purchase_full || 0} CTN / {selectedItemForQty.last_purchase_pcs || 0} PCS
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between text-xs pt-1 border-t border-zinc-200/50 dark:border-zinc-800">
                                                <span className="text-[9px] font-bold uppercase text-zinc-700">Last Supplier</span>
                                                <span className="font-bold text-zinc-800 dark:text-zinc-200 uppercase truncate max-w-[140px]">
                                                    {selectedItemForQty.last_supplier || (selectedItemForQty.has_purchases ? 'MARKET_DIRECT' : 'N/A')}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </TooltipProvider>
    );
};
