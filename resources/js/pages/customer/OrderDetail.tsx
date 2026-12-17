import React from "react";
import { Head, Link } from "@inertiajs/react";
import CustomerPortalLayout from "@/layouts/CustomerPortalLayout";
import { formatAmount } from "@/lib/format-utils";
import {
    ArrowLeft,
    FileText,
    MessageCircle,
    Download,
    ExternalLink,
    Receipt,
    Truck,
    Tag,
    MessageSquare,
    Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface CustomerUser {
    id: number;
    name: string;
    username: string;
    mobile: string;
    business_name?: string | null;
    approval_status: string;
    account_id?: number | null;
    account?: {
        id: number;
        code: string;
        title: string;
    } | null;
}

interface OrderItem {
    id: number;
    item_id?: number;
    product_id?: number;
    item_name?: string;
    item_name_snapshot?: string;
    quantity?: number;
    total_pcs?: number;
    qty_carton?: number | null;
    qty_pcs?: number | null;
    packing_qty_snapshot?: number | null;
    unit_price?: number;
    price_piece?: number;
    retail_price?: number | null;
    subtotal?: number;
    line_subtotal?: number;
    item?: {
        id: number;
        title: string;
        code?: string;
        trade_price?: number;
        retail?: number;
        packing_size?: number;
        packing_qty?: number;
    } | null;
}

interface RevisionItem {
    id: number;
    item_id: number;
    item_name: string;
    quantity: number;
    unit_price: number;
    subtotal: number;
}

interface Revision {
    id: number;
    revision_number: number;
    status: "Pending" | "Accepted" | "Rejected";
    subtotal: number;
    discount_amount: number;
    delivery_charges: number;
    payable_amount: number;
    notes: string;
    created_at: string;
    items: RevisionItem[];
}

interface HistoryEntry {
    id: number;
    action: string;
    actor_type: string;
    description: string;
    created_at: string;
}

interface OnlineOrder {
    id: number;
    order_no: string;
    revision_number?: number;
    status: "pending" | "under_review" | "awaiting_customer_acceptance" | "confirmed" | "canceled" | string;
    subtotal: number;
    discount_type?: string;
    discount_rate?: number;
    discount_amount: number;
    delivery_charges: number;
    payable_amount: number;
    submitted_at: string;
    customer_remarks: string | null;
    customer_notes?: string | null;
    cancellation_reason: string | null;
    items: OrderItem[];
    revisions: Revision[];
    active_revision?: Revision | null;
    histories: HistoryEntry[];
    sale_id?: number | null;
    sale?: {
        id: number;
        invoice: string;
        net_total: number;
        extra_discount?: number;
        total_receivable?: number;
        paid_amount?: number;
        remaining_amount?: number;
        status?: string;
    } | null;
}

interface Props {
    customer: CustomerUser;
    order: OnlineOrder;
    previousBalance?: number;
}

export default function CustomerOrderDetail({ customer, order, previousBalance = 0 }: Props) {
    const formatRs = (amount: number) => `Rs ${formatAmount(amount)}`;
    const whatsappAdminNumber = "923318102001"; // Haramain WhatsApp Support (0331 8102001)
    const whatsappHelpUrl = `https://wa.me/${whatsappAdminNumber}?text=${encodeURIComponent(
        `Assalam-o-Alaikum, I have an inquiry regarding my Online Order #${order.order_no} (Customer: ${customer.name}, Mobile: ${customer.mobile}).`
    )}`;

    return (
        <CustomerPortalLayout customer={customer}>
            <Head title={`Order #${order.order_no} - Haramain Traders`} />

            <div className="space-y-6">
                {/* Order Top Banner */}
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <Link
                            href="/customer/orders"
                            className="p-2 rounded-xl text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700"
                        >
                            <ArrowLeft className="w-5 h-5" />
                        </Link>
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="font-extrabold text-lg tracking-tight text-zinc-900 dark:text-zinc-100">
                                    Order #{order.order_no}
                                </span>
                                <Badge
                                    className={
                                        order.status === "confirmed"
                                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300 capitalize text-[11px]"
                                            : order.status === "canceled"
                                            ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-300 capitalize text-[11px]"
                                            : order.status === "under_review"
                                            ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border-blue-300 capitalize text-[11px]"
                                            : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-300 capitalize text-[11px]"
                                    }
                                >
                                    {order.status.replace(/_/g, " ")}
                                </Badge>
                                {(order.revision_number ?? 0) > 0 && (
                                    <Badge variant="outline" className="text-[10px] text-zinc-500 border-zinc-300">
                                        Updated by Admin
                                    </Badge>
                                )}
                            </div>
                            <div className="text-xs text-zinc-400 mt-0.5">
                                Submitted on{" "}
                                {new Date(order.submitted_at).toLocaleDateString("en-PK", {
                                    day: "2-digit",
                                    month: "short",
                                    year: "numeric",
                                })}
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <a
                            href={`/customer/orders/${order.order_no}/invoice-pdf`}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            <Button size="sm" variant="outline" className="text-xs h-9 font-semibold border-zinc-300">
                                <FileText className="w-4 h-4 mr-1.5 text-orange-600" />
                                Order PDF
                            </Button>
                        </a>
                        <a href={whatsappHelpUrl} target="_blank" rel="noopener noreferrer">
                            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-9 px-4 rounded-xl font-bold shadow-sm">
                                <MessageCircle className="w-4 h-4 mr-1.5" />
                                WhatsApp Support (0331 8102001)
                            </Button>
                        </a>
                    </div>
                </div>

                {/* Confirmed Invoice Notification & Actions */}
                {order.sale ? (
                    <div className="p-5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/40 border-2 border-emerald-300 dark:border-emerald-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-start sm:items-center gap-3">
                            <div className="p-2.5 bg-emerald-600 text-white rounded-xl shadow-sm shrink-0">
                                <Receipt className="w-6 h-6" />
                            </div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <span className="font-black text-base text-emerald-950 dark:text-emerald-100">
                                        Sales Invoice #{order.sale.invoice}
                                    </span>
                                    <Badge className="bg-emerald-600 text-white border-0 text-[11px] px-2 py-0.5">
                                        Confirmed
                                    </Badge>
                                </div>
                                <p className="text-xs text-emerald-800 dark:text-emerald-300 mt-0.5">
                                    Official ERP invoice generated. You can view or download the complete invoice PDF for your business records.
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                            <a
                                href={`/customer/orders/${order.order_no}/invoice-pdf`}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                <Button size="sm" variant="outline" className="h-9 text-xs font-bold border-emerald-300 text-emerald-800 hover:bg-emerald-100 dark:text-emerald-200 dark:hover:bg-emerald-900/50">
                                    <ExternalLink className="w-3.5 h-3.5 mr-1.5" />
                                    View Invoice
                                </Button>
                            </a>
                            <a
                                href={`/customer/orders/${order.order_no}/invoice-pdf`}
                                download={`Invoice-${order.sale.invoice}.pdf`}
                            >
                                <Button size="sm" className="h-9 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm">
                                    <Download className="w-3.5 h-3.5 mr-1.5" />
                                    Download PDF
                                </Button>
                            </a>
                        </div>
                    </div>
                ) : (
                    <div className="p-4 rounded-xl bg-zinc-100/70 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-zinc-600 dark:text-zinc-400">
                        <div className="flex items-center gap-2.5">
                            <Info className="w-4 h-4 text-orange-600 shrink-0" />
                            <span>
                                <strong>Order Status:</strong> Currently{" "}
                                <span className="capitalize font-semibold text-zinc-800 dark:text-zinc-200">{order.status.replace(/_/g, " ")}</span>. You can view or download your provisional order bill at any time.
                            </span>
                        </div>
                        <a
                            href={`/customer/orders/${order.order_no}/invoice-pdf`}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            <Button size="sm" variant="outline" className="text-xs h-8 border-zinc-300">
                                <Download className="w-3.5 h-3.5 mr-1.5 text-zinc-500" />
                                Download Order PDF
                            </Button>
                        </a>
                    </div>
                )}

                {/* Customer Instructions / Remarks Card */}
                <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-sm space-y-2">
                    <div className="flex items-center gap-2 text-zinc-900 dark:text-zinc-100 font-bold text-sm">
                        <MessageSquare className="w-4 h-4 text-amber-500" />
                        <span>Order Instructions & Remarks</span>
                    </div>
                    <div className="p-3.5 bg-amber-50/60 dark:bg-amber-950/20 rounded-xl border border-amber-200/60 dark:border-amber-800/40 text-xs text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap font-medium">
                        {order.customer_remarks || order.customer_notes ? (
                            <span>{order.customer_remarks || order.customer_notes}</span>
                        ) : (
                            <span className="text-zinc-400 italic">No special instructions or remarks provided for this order.</span>
                        )}
                    </div>
                </div>

                {/* Invoice Items Manifest & Financial Summary (Exact Match to Admin Order Manifest) */}
                {(() => {
                    const lines = (order.items || []).map((item) => {
                        const productMeta = item.item;
                        const packing = Math.max(
                            1,
                            Number(
                                item.packing_qty_snapshot ||
                                    productMeta?.packing_size ||
                                    productMeta?.packing_qty ||
                                    1
                            )
                        );
                        const totalPcs = Number(item.total_pcs ?? item.quantity ?? 0);
                        const boxQty =
                            item.qty_carton !== undefined && item.qty_carton !== null
                                ? Number(item.qty_carton)
                                : Math.floor(totalPcs / packing);
                        const pcsQty =
                            item.qty_pcs !== undefined && item.qty_pcs !== null
                                ? Number(item.qty_pcs)
                                : totalPcs % packing;
                        const retailPrice = Number(productMeta?.retail ?? item.retail_price ?? 0);
                        const rate = Number(item.price_piece ?? item.unit_price ?? productMeta?.trade_price ?? 0);
                        const billablePcs = boxQty * packing + pcsQty || totalPcs;
                        const grossLine = billablePcs * rate;
                        const lineNet = Number(item.line_subtotal ?? item.subtotal ?? grossLine);
                        const lineDisc = Math.max(0, Math.round((grossLine - lineNet) * 100) / 100);
                        const discPercent = grossLine > 0 ? (lineDisc / grossLine) * 100 : 0;
                        const afterDiscRate = rate * (1 - discPercent / 100);
                        const title = item.item_name || item.item_name_snapshot || productMeta?.title || "Item";

                        return {
                            id: item.id,
                            title,
                            boxQty,
                            pcsQty,
                            retailPrice,
                            rate,
                            discPercent,
                            lineDisc,
                            afterDiscRate,
                            lineNet,
                        };
                    });

                    const totalBoxes = lines.reduce((a, b) => a + b.boxQty, 0);
                    const totalPcs = lines.reduce((a, b) => a + b.pcsQty, 0);
                    const totalItemDiscount = lines.reduce((a, b) => a + b.lineDisc, 0);
                    const itemsNetTotal = lines.reduce((a, b) => a + b.lineNet, 0);

                    const courierCharges = Number(order.delivery_charges || 0);
                    const extraDiscount = Number(order.discount_amount || 0);
                    const totalRs = Number(
                        order.payable_amount ?? Math.max(0, itemsNetTotal + courierCharges - extraDiscount)
                    );
                    const prevBal = Number(previousBalance || 0);
                    const totalBalance = totalRs + prevBal;
                    const cashReceived = Number(order.sale?.paid_amount || 0);
                    const totalReceivable = totalBalance - cashReceived;

                    return (
                        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-xs border-collapse min-w-[720px]">
                                    <thead>
                                        <tr className="bg-zinc-50/80 dark:bg-zinc-950/40 text-zinc-500 dark:text-zinc-400 border-b border-zinc-200 dark:border-zinc-800">
                                            <th
                                                rowSpan={2}
                                                className="px-4 py-2.5 text-left font-bold uppercase tracking-wider text-[10px] w-10"
                                            >
                                                #
                                            </th>
                                            <th
                                                rowSpan={2}
                                                className="px-3 py-2.5 text-left font-bold uppercase tracking-wider text-[10px]"
                                            >
                                                Description of Goods
                                            </th>
                                            <th
                                                colSpan={2}
                                                className="px-3 py-1.5 text-center font-bold uppercase tracking-wider text-[10px] border-b border-zinc-200/80 dark:border-zinc-800"
                                            >
                                                Quantity
                                            </th>
                                            <th
                                                rowSpan={2}
                                                className="px-4 py-2.5 text-right font-bold uppercase tracking-wider text-[10px]"
                                            >
                                                Retail
                                            </th>
                                            <th
                                                rowSpan={2}
                                                className="px-4 py-2.5 text-right font-bold uppercase tracking-wider text-[10px]"
                                            >
                                                Rate
                                            </th>
                                            <th
                                                rowSpan={2}
                                                className="px-4 py-2.5 text-right font-bold uppercase tracking-wider text-[10px]"
                                            >
                                                Disc %
                                            </th>
                                            <th
                                                rowSpan={2}
                                                className="px-4 py-2.5 text-right font-bold uppercase tracking-wider text-[10px]"
                                            >
                                                After Discount
                                            </th>
                                            <th
                                                rowSpan={2}
                                                className="px-5 py-2.5 text-right font-bold uppercase tracking-wider text-[10px]"
                                            >
                                                Net Amount
                                            </th>
                                        </tr>
                                        <tr className="bg-zinc-50/80 dark:bg-zinc-950/40 text-zinc-500 dark:text-zinc-400 border-b border-zinc-200 dark:border-zinc-800">
                                            <th className="px-3 py-1.5 text-center font-bold uppercase tracking-wider text-[10px] w-16">
                                                Box
                                            </th>
                                            <th className="px-3 py-1.5 text-center font-bold uppercase tracking-wider text-[10px] w-16">
                                                Pcs
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                                        {lines.map((line, index) => (
                                            <tr
                                                key={line.id}
                                                className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/30 transition-colors"
                                            >
                                                <td className="px-4 py-3.5 text-zinc-400 font-mono">{index + 1}</td>
                                                <td className="px-3 py-3.5">
                                                    <p className="font-bold text-zinc-900 dark:text-zinc-100 uppercase">
                                                        {line.title}
                                                    </p>
                                                </td>
                                                <td className="px-3 py-3.5 text-center font-mono font-bold text-zinc-900 dark:text-zinc-100">
                                                    {formatAmount(line.boxQty)}
                                                </td>
                                                <td className="px-3 py-3.5 text-center font-mono font-bold text-zinc-900 dark:text-zinc-100">
                                                    {formatAmount(line.pcsQty)}
                                                </td>
                                                <td className="px-4 py-3.5 text-right font-mono font-bold text-zinc-900 dark:text-zinc-100">
                                                    {formatRs(line.retailPrice)}
                                                </td>
                                                <td className="px-4 py-3.5 text-right font-mono font-bold text-zinc-900 dark:text-zinc-100">
                                                    {formatRs(line.rate)}
                                                </td>
                                                <td className="px-4 py-3.5 text-right font-mono font-bold text-zinc-900 dark:text-zinc-100">
                                                    {formatAmount(line.discPercent)}
                                                </td>
                                                <td className="px-4 py-3.5 text-right font-mono font-bold text-zinc-900 dark:text-zinc-100">
                                                    {formatRs(line.afterDiscRate)}
                                                </td>
                                                <td className="px-5 py-3.5 text-right font-mono font-bold text-zinc-900 dark:text-zinc-100">
                                                    {formatRs(line.lineNet)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot className="bg-zinc-50/50 dark:bg-zinc-950/20 font-black text-xs border-t border-zinc-200 dark:border-zinc-800">
                                        <tr>
                                            <td colSpan={2} className="px-4 py-3 text-zinc-600 dark:text-zinc-400 font-bold">
                                                Total
                                            </td>
                                            <td className="px-3 py-3 text-center font-mono text-zinc-900 dark:text-zinc-100">
                                                {formatAmount(totalBoxes)}
                                            </td>
                                            <td className="px-3 py-3 text-center font-mono text-zinc-900 dark:text-zinc-100">
                                                {formatAmount(totalPcs)}
                                            </td>
                                            <td colSpan={2} />
                                            <td className="px-4 py-3 text-right font-mono text-zinc-900 dark:text-zinc-100">
                                                -{formatRs(totalItemDiscount)}
                                            </td>
                                            <td />
                                            <td className="px-5 py-3 text-right font-mono text-zinc-900 dark:text-zinc-100">
                                                {formatRs(itemsNetTotal)}
                                            </td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>

                            {/* Bottom 2-Column Summary (Matching Admin Invoice Manifest) */}
                            <div className="p-5 sm:p-6 border-t border-zinc-200 dark:border-zinc-800 grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                                <div className="space-y-12">
                                    <div className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                                        Total # Of Items:{" "}
                                        <span className="font-mono font-black ml-1">{lines.length}</span>
                                    </div>
                                    <div className="w-48 pt-2 border-t border-zinc-200 dark:border-zinc-700 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                                        Check By Name &amp; Time
                                    </div>
                                </div>

                                <div className="space-y-2.5 text-xs">
                                    <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
                                        <span>Courier Charges :-</span>
                                        <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
                                            {formatRs(courierCharges)}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-zinc-900 dark:text-zinc-100 font-bold">
                                        <span>Extra Discount :-</span>
                                        <span className="font-mono">-{formatRs(extraDiscount)}</span>
                                    </div>
                                    <div className="flex items-center justify-between text-zinc-900 dark:text-zinc-100 font-bold">
                                        <span>Total Rs. :-</span>
                                        <span className="font-mono">{formatRs(totalRs)}</span>
                                    </div>
                                    <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
                                        <span>Previous Balance :-</span>
                                        <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
                                            {formatRs(prevBal)}
                                        </span>
                                    </div>
                                    <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-zinc-900 dark:text-zinc-100 font-bold">
                                        <span>Total Balance :-</span>
                                        <span className="font-mono">{formatRs(totalBalance)}</span>
                                    </div>
                                    <div className="flex items-center justify-between text-zinc-900 dark:text-zinc-100 font-bold">
                                        <span>Cash Received :-</span>
                                        <span className="font-mono">{formatRs(cashReceived)}</span>
                                    </div>
                                    <div className="pt-2.5 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-sm font-black text-zinc-950 dark:text-zinc-50">
                                        <span>Total Receivable :</span>
                                        <span className="font-mono">{formatRs(totalReceivable)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })()}

                {/* Activity Log */}
                <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-sm space-y-3">
                    <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100">Status Updates</h3>
                    <div className="space-y-3">
                        {order.histories.map((hist) => (
                            <div key={hist.id} className="flex gap-3 text-xs">
                                <div className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                                <div>
                                    <div className="font-semibold text-zinc-800 dark:text-zinc-200">
                                        {hist.description}
                                    </div>
                                    <div className="text-zinc-400 text-[11px]">
                                        {new Date(hist.created_at).toLocaleString("en-PK", {
                                            day: "2-digit",
                                            month: "short",
                                            hour: "2-digit",
                                            minute: "2-digit",
                                        })}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </CustomerPortalLayout>
    );
}

