"use client";

import React, { JSX, useState } from "react";
import { WhatsAppSlipModal } from "@/components/WhatsApp/WhatsAppSlipModal";
import {
    ColumnDef,
    SortingState,
    VisibilityState,
    getCoreRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    useReactTable,
    flexRender,
} from "@tanstack/react-table";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table";
import { 
    Eye, 
    Edit2, 
    Trash2, 
    MoreHorizontal, 
    CheckCircle, 
    RotateCw, 
    RefreshCcw,
    MessageCircle,
    ChevronUp, 
    ChevronDown, 
    ChevronLeft as IconChevronLeft, 
    ChevronRight as IconChevronRight, 
    ChevronsLeft as IconChevronsLeft, 
    ChevronsRight as IconChevronsRight, 
    Clock, 
    AlertCircle,
    Printer
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { router } from "@inertiajs/react";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";


/* ------------------------------
   ✔️ Status Type (Fixes All TS Errors)
--------------------------------- */
export type SaleStatus = "Completed" | "Partial Return" | "Returned" | "Pending Order" | "Canceled" | "Partial";

/* ------------------------------
   ✔️ Main Interface
--------------------------------- */
interface Sales {
    extra_discount: number;
    id: number;
    date: string;
    created_at?: string;
    invoice: string;
    code: string;
    status: SaleStatus; // <-- FIXED HERE
    is_online: boolean;
    customer_id: number;
    salesman_id: number;
    no_of_items: number;
    gross_total: number;
    discount_total: number;
    tax_total: number;
    net_total: number;
    courier_charges: number;
    paid_amount: number;
    remaining_amount: number;
    customer: {
        id: number;
        title: string;
    };
    salesman: {
        id: number;
        name: string;
    };
}

interface DataTableProps {
    data: Sales[];
}

export default function DataTable({ data }: DataTableProps) {
    const [sorting, setSorting] = useState<SortingState>([]);
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
    const [rowSelection, setRowSelection] = useState({});
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [saleToDelete, setSaleToDelete] = useState<Sales | null>(null);
    const [waSaleId, setWaSaleId] = useState<number | null>(null);

    /* ------------------------------
       ✔️ Status Map (Type-Safe)
    --------------------------------- */
    const statusMap: Record<SaleStatus, { color: string; icon: JSX.Element }> = {
        Completed: {
            color: "bg-green-100 text-green-800",
            icon: <CheckCircle size={14} />,
        },
        "Partial Return": {
            color: "bg-yellow-100 text-yellow-800",
            icon: <RotateCw size={14} />,
        },
        Returned: {
            color: "bg-red-100 text-red-800",
            icon: <RefreshCcw size={14} />,
        },
        "Pending Order": {
            color: "bg-orange-100 text-orange-800",
            icon: <Clock size={14} />,
        },
        Canceled: {
            color: "bg-gray-100 text-gray-800",
            icon: <AlertCircle size={14} />,
        },
        Partial: {
            color: "bg-indigo-100 text-indigo-800",
            icon: <RefreshCcw size={14} />,
        },
    };

    /* ------------------------------
         ✔️ TABLE COLUMNS
    --------------------------------- */
    const columns: ColumnDef<Sales>[] = [
        {
            accessorKey: "date",
            header: "Date",
            cell: ({ row }) => {
                const date = new Date(row.original.date);
                const createdAt = row.original.created_at ? new Date(row.original.created_at) : null;

                const dateStr = date.toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                });

                const timeStr = createdAt
                    ? createdAt.toLocaleTimeString("en-US", {
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: true,
                      })
                    : "---";

                return (
                    <div>
                        <div>{dateStr}</div>
                        <div className="text-xs text-muted-foreground font-medium">Time : {timeStr}</div>
                    </div>
                );
            },
        },
        {
            accessorKey: "invoice",
            header: "Invoice",
            cell: ({ row }) => (
                <div 
                    className="flex flex-col cursor-pointer group w-fit"
                    onClick={() => router.visit(`/sales/${row.original.id}/view`)}
                >
                    <div className="flex items-center gap-2">
                        <span className="font-bold group-hover:text-orange-600 transition-colors underline-offset-4 group-hover:underline">{row.original.invoice}</span>
                    </div>
                    <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                        Code: {row.original.code}
                        {Number(row.original.is_online) === 1 && (
                            <Badge 
                                variant="outline" 
                                className="text-[9px] h-3.5 px-1 border-green-200 bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800/50 font-bold uppercase tracking-tighter flex items-center gap-1 animate-pulse"
                            >
                                <span className="relative flex h-1.5 w-1.5">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-green-500"></span>
                                </span>
                                Online
                            </Badge>
                        )}
                    </div>
                </div>
            )
        },
        // Code column removed
        {
            accessorKey: "customer.title",
            header: "Customer",
            cell: ({ row }) => {
                const isOnline = Boolean(Number(row.original.is_online));
                const salesmanName = row.original.salesman?.name;
                return (
                    <div>
                        <div>{row.original.customer?.title}</div>
                        <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                            <span>Salesman:</span>
                            {isOnline ? (
                                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                    {salesmanName ? `${salesmanName} (ONLINE)` : "ONLINE"}
                                </span>
                            ) : (
                                <span>{salesmanName || "-"}</span>
                            )}
                        </div>
                    </div>
                );
            }
        },
        { accessorKey: "no_of_items", header: "Items" },
        { 
            accessorKey: "gross_total", 
            header: "Gross Total",
            cell: ({ row }) => {
                const gross = Number(row.original.gross_total || 0);
                const courier = Number(row.original.courier_charges || 0);
                return <span className="font-mono">{(gross + courier).toLocaleString()}</span>;
            }
        },
        { 
            accessorKey: "discount_total", 
            header: "Discount",
            cell: ({ row }) => {
                const discTotal = Number(row.original.discount_total || 0);
                const extraDisc = Number(row.original.extra_discount || 0);
                return (
                    <div>
                        <div className="font-mono text-sm">{discTotal.toLocaleString()}</div>
                        {extraDisc > 0 && (
                            <div className="text-[10px] font-bold text-rose-600 bg-rose-50 dark:bg-rose-950/20 px-1 py-0.5 rounded border border-rose-100 dark:border-rose-900/30 w-fit font-mono mt-0.5">
                                Extra: -{extraDisc.toLocaleString()}
                            </div>
                        )}
                    </div>
                );
            }
        },
        { 
            accessorKey: "net_total", 
            header: "Net Total",
            cell: ({ row }) => {
                const net = Number(row.original.net_total || 0);
                const extraDisc = Number(row.original.extra_discount || 0);
                const finalNet = net - extraDisc;
                return (
                    <div className="font-mono text-sm font-semibold">
                        {finalNet.toLocaleString()}
                        {extraDisc > 0 && (
                            <div className="text-[9px] text-muted-foreground line-through opacity-70">
                                {net.toLocaleString()}
                            </div>
                        )}
                    </div>
                );
            }
        },
        { 
            accessorKey: "paid_amount", 
            header: "Paid",
            cell: ({ row }) => <span className="font-mono text-emerald-600 font-semibold">{Number(row.original.paid_amount || 0).toLocaleString()}</span>
        },
        { 
            accessorKey: "remaining_amount", 
            header: "Remaining",
            cell: ({ row }) => {
                const rem = Number(row.original.remaining_amount || 0);
                return (
                    <span className={`font-mono font-semibold ${rem > 0 ? 'text-rose-600' : 'text-zinc-500'}`}>
                        {rem.toLocaleString()}
                    </span>
                );
            }
        },

        /* ------------------------------
           ✔️ Status Column (Color + Icon)
        --------------------------------- */
        {
            accessorKey: "status",
            header: () => <div className="text-center w-full">Status</div>,
            cell: ({ row }) => {
                const status = row.original.status;
                const config = statusMap[status] || {
                    color: "bg-gray-100 text-gray-800 border-gray-200",
                    icon: <AlertCircle size={14} />,
                };

                const { color, icon } = config;

                return (
                    <div className="flex items-center justify-center">
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <div className={cn(
                                    "h-7 w-7 rounded-full border flex items-center justify-center transition-all hover:scale-110 cursor-pointer shadow-sm",
                                    color
                                )}>
                                    {icon}
                                </div>
                            </TooltipTrigger>
                            <TooltipContent side="top" className="text-[10px] font-black uppercase tracking-wider bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-none shadow-xl">
                                {status}
                            </TooltipContent>
                        </Tooltip>
                    </div>
                );
            },
        },

        /* ------------------------------
           ✔️ Actions Menu
        --------------------------------- */
        {
            id: "actions",
            header: "Actions",
            enableHiding: false,
            cell: ({ row }) => {
                const sale = row.original;

                return (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                                <MoreHorizontal />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            {sale.status === "Pending Order" && (
                                <>
                                    <DropdownMenuItem 
                                        className="text-green-600 font-bold focus:text-green-700 focus:bg-green-50"
                                        onClick={() => router.post(`/sales/${sale.id}/confirm`)}
                                    >
                                        <CheckCircle size={14} className="mr-2" /> Confirm Order
                                    </DropdownMenuItem>
                                    <DropdownMenuItem 
                                        className="text-orange-600 font-bold focus:text-orange-700 focus:bg-orange-50"
                                        onClick={() => router.post(`/sales/${sale.id}/cancel`)}
                                    >
                                        <AlertCircle size={14} className="mr-2" /> Cancel Order
                                    </DropdownMenuItem>
                                </>
                            )}
                            
                            
                            <DropdownMenuItem 
                                className="font-medium focus:bg-slate-50"
                                onClick={() => router.visit(`/sales/${sale.id}/view`)}
                            >
                                <Eye size={14} className="mr-2 text-slate-500" /> View Invoice
                            </DropdownMenuItem>

                            <DropdownMenuItem 
                                className="font-medium focus:bg-blue-50 text-blue-600"
                                onClick={() => window.open(`/sales/${sale.id}/pdf?format=small`, '_blank')}
                            >
                                <Printer size={14} className="mr-2" /> Print Thermal
                            </DropdownMenuItem>

                            <DropdownMenuItem 
                                className="font-medium focus:bg-blue-50 text-blue-600"
                                onClick={() => window.open(`/sales/${sale.id}/pdf?format=big`, '_blank')}
                            >
                                <Printer size={14} className="mr-2" /> Print A4
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                                className="font-bold focus:bg-emerald-50 text-emerald-700 dark:text-emerald-400"
                                onClick={() => setWaSaleId(sale.id)}
                            >
                                <MessageCircle size={14} className="mr-2 text-[#128C7E]" /> WhatsApp A4 Slip
                            </DropdownMenuItem>
                            {!Boolean(Number(sale.is_online)) && (
                                <DropdownMenuItem 
                                    className="font-medium focus:bg-slate-50"
                                    onClick={() => router.visit(`/sales/${sale.id}/edit`)}
                                >
                                    <Edit2 size={14} className="mr-2 text-slate-500" /> Edit Invoice
                                </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                                className="text-rose-600 font-bold focus:text-rose-700 focus:bg-rose-50"
                                onSelect={(e) => {
                                    e.preventDefault();
                                    setSaleToDelete(sale);
                                    setIsDeleteDialogOpen(true);
                                }}
                            >
                                <Trash2 size={14} className="mr-2" /> Delete Permanent
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                );
            },
        },
    ];

    /* ------------------------------
       ✔️ React Table Instance
    --------------------------------- */
    const table = useReactTable({
        data,
        columns,
        onSortingChange: setSorting,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        getSortedRowModel: getSortedRowModel(),
        onColumnVisibilityChange: setColumnVisibility,
        onRowSelectionChange: setRowSelection,
        state: { sorting, columnVisibility, rowSelection },
    });

    /* ------------------------------
       ✔️ RENDER TABLE
    --------------------------------- */
    return (
        <TooltipProvider>
            <div className="w-full min-w-0">
                <div className="rounded-xl border border-border overflow-x-auto bg-card shadow-sm">
                    <Table>
                        <TableHeader className="bg-muted sticky top-0 z-10">
                            <TableRow>
                                {table.getHeaderGroups().map((headerGroup) =>
                                    headerGroup.headers.map((header) => (
                                        <TableHead key={header.id} className="whitespace-nowrap px-3 py-2 h-10 text-white font-bold bg-orange-400">
                                            <div onClick={() => header.column.toggleSorting()} className="flex items-center cursor-pointer hover:text-white/80 transition-colors">
                                                {flexRender(header.column.columnDef.header, header.getContext())}
                                                {header.column.getIsSorted() === "asc" && (
                                                    <ChevronUp className="w-4 h-4 ml-1 inline" />
                                                )}
                                                {header.column.getIsSorted() === "desc" && (
                                                    <ChevronDown className="w-4 h-4 ml-1 inline" />
                                                )}
                                            </div>
                                        </TableHead>
                                    )),
                                )}
                            </TableRow>
                        </TableHeader>

                        <TableBody>
                            {table.getRowModel().rows.length ? (
                                table.getRowModel().rows.map((row) => (
                                    <TableRow key={row.id} className="h-10">
                                        {row.getVisibleCells().map((cell) => (
                                            <TableCell key={cell.id} className="py-2 px-3 whitespace-nowrap">
                                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={12} className="text-center py-6">
                                        No Sales Records Found
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>

                    {/* Pagination Footer */}
                    <div className="flex items-center justify-between px-4 py-3 border-t">
                        <div className="hidden flex-1 text-sm text-muted-foreground lg:flex">
                            {table.getFilteredSelectedRowModel().rows.length} of{" "}
                            {table.getFilteredRowModel().rows.length} row(s) selected.
                        </div>

                        <div className="flex w-full items-center gap-8 lg:w-fit">
                            {/* Rows per page */}
                            <div className="hidden items-center gap-2 lg:flex">
                                <Label className="text-sm font-medium">Rows per page</Label>
                                <Select
                                    value={`${table.getState().pagination.pageSize}`}
                                    onValueChange={(value) => table.setPageSize(Number(value))}
                                >
                                    <SelectTrigger size="sm" className="w-20">
                                        <SelectValue placeholder={table.getState().pagination.pageSize} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {[10, 20, 30, 40, 50, 100].map((pageSize) => (
                                            <SelectItem key={pageSize} value={`${pageSize}`}>
                                                {pageSize}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Page Info */}
                            <div className="text-sm font-medium">
                                Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
                            </div>

                            {/* Pagination Buttons */}
                            <div className="flex items-center gap-2">
                                <Button
                                    variant="outline"
                                    className="hidden h-8 w-8 p-0 lg:flex"
                                    onClick={() => table.setPageIndex(0)}
                                    disabled={!table.getCanPreviousPage()}
                                >
                                    <IconChevronsLeft className="h-4 w-4" />
                                </Button>

                                <Button
                                    variant="outline"
                                    className="size-8"
                                    onClick={() => table.previousPage()}
                                    disabled={!table.getCanPreviousPage()}
                                >
                                    <IconChevronLeft className="h-4 w-4" />
                                </Button>

                                <Button
                                    variant="outline"
                                    className="size-8"
                                    onClick={() => table.nextPage()}
                                    disabled={!table.getCanNextPage()}
                                >
                                    <IconChevronRight className="h-4 w-4" />
                                </Button>

                                <Button
                                    variant="outline"
                                    className="hidden size-8 lg:flex"
                                    onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                                    disabled={!table.getCanNextPage()}
                                >
                                    <IconChevronsRight className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    </div>

                </div>
            </div>

            {/* Deletion Confirmation Dialog */}
            <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="text-destructive flex items-center gap-2">
                            <Trash2 className="size-5 text-rose-600" />
                            Confirm Permanent Deletion
                        </DialogTitle>
                        <DialogDescription className="text-xs text-muted-foreground pt-1">
                            Are you sure you want to permanently delete invoice <span className="font-bold text-foreground">{saleToDelete?.invoice}</span>?
                        </DialogDescription>
                    </DialogHeader>

                    {saleToDelete && (
                        <div className="rounded-lg border border-border/70 bg-muted/40 p-3 space-y-2.5 text-xs">
                            <div className="space-y-1 pb-2 border-b border-border/50">
                                <div className="flex justify-between items-center">
                                    <span className="text-muted-foreground">Customer:</span>
                                    <span className="font-semibold text-foreground">{saleToDelete.customer?.title || "N/A"}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-muted-foreground">Bill Net Total:</span>
                                    <span className="font-semibold text-foreground">Rs. {Number(saleToDelete.net_total || 0).toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-muted-foreground">Paid Amount:</span>
                                    <span className={`font-semibold ${Number(saleToDelete.paid_amount || 0) > 0 ? "text-emerald-600 dark:text-emerald-400 font-bold" : "text-muted-foreground"}`}>
                                        Rs. {Number(saleToDelete.paid_amount || 0).toLocaleString()}
                                    </span>
                                </div>
                            </div>

                            <div className="space-y-1.5 text-[11px]">
                                <div className="font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                                    <AlertCircle className="size-3.5 shrink-0" />
                                    <span>What will happen upon deletion:</span>
                                </div>
                                <ul className="list-disc list-inside space-y-1 text-muted-foreground pl-1">
                                    <li>Sold quantities ({saleToDelete.no_of_items} item lines) will be automatically returned back to warehouse inventory.</li>
                                    {Number(saleToDelete.paid_amount || 0) > 0 ? (
                                        <li className="text-rose-600 dark:text-rose-400 font-medium">
                                            Instant checkout payment voucher (Rs. {Number(saleToDelete.paid_amount || 0).toLocaleString()}) will be safely deleted, restoring customer and cash/bank ledger balances.
                                        </li>
                                    ) : (
                                        <li>No checkout payment was recorded on this bill; customer debit charge will simply be removed.</li>
                                    )}
                                    <li>Salesman commission from this sale (if credited) will be automatically reversed.</li>
                                </ul>
                            </div>
                        </div>
                    )}

                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() => {
                                if (saleToDelete) {
                                    router.delete(`/sales/${saleToDelete.id}/delete`, {
                                        onSuccess: () => setIsDeleteDialogOpen(false)
                                    });
                                }
                            }}
                        >
                            Confirm Delete
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <WhatsAppSlipModal
                open={waSaleId !== null}
                onOpenChange={(open) => { if (!open) setWaSaleId(null); }}
                type="sale"
                recordId={waSaleId}
            />
        </TooltipProvider>
    );
}
