<?php

namespace App\Services;

use App\Models\Account;
use App\Models\Firm;
use App\Models\Payment;
use App\Models\Purchase;
use App\Models\PurchaseReturn;
use App\Models\Sales;
use App\Models\SalesReturn;
use App\Models\SupplierOrder;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\Carbon;
use Illuminate\Support\Facades\URL;
use InvalidArgumentException;

class WhatsAppSlipService
{
    public const VALID_TYPES = [
        'sale',
        'sales_return',
        'purchase',
        'purchase_return',
        'payment',
        'supplier_order',
    ];

    /**
     * Prepare WhatsApp slip payload (party info, normalized phone, formatted message, and A4 PDF URLs).
     */
    public function prepare(string $type, int $id): array
    {
        $this->assertValidType($type);

        $signedPdfUrl = URL::temporarySignedRoute(
            'whatsapp.slip.pdf',
            now()->addDays(30),
            ['type' => $type, 'id' => $id]
        );
        $downloadPdfUrl = route('whatsapp.slip.download', ['type' => $type, 'id' => $id]);

        return match ($type) {
            'sale' => $this->prepareSale($id, $signedPdfUrl, $downloadPdfUrl),
            'sales_return' => $this->prepareSalesReturn($id, $signedPdfUrl, $downloadPdfUrl),
            'purchase' => $this->preparePurchase($id, $signedPdfUrl, $downloadPdfUrl),
            'purchase_return' => $this->preparePurchaseReturn($id, $signedPdfUrl, $downloadPdfUrl),
            'payment' => $this->preparePayment($id, $signedPdfUrl, $downloadPdfUrl),
            'supplier_order' => $this->prepareSupplierOrder($id, $signedPdfUrl, $downloadPdfUrl),
        };
    }

    /**
     * Generate the exact A4 DomPDF instance and filename for any supported slip type.
     */
    public function generateA4Pdf(string $type, int $id): array
    {
        $this->assertValidType($type);

        switch ($type) {
            case 'sale':
                $sale = Sales::with('customer', 'salesman', 'items.item', 'messageLine')->findOrFail($id);
                $firm = $this->resolveFirm($sale->firm_id);
                $sale->returns = SalesReturn::with(['items.item'])
                    ->where('original_invoice', $sale->invoice)
                    ->get();
                $pdfPaymentSummary = $this->getSalePdfPaymentSummary($sale);
                $pdf = Pdf::loadView('pdf.sale', compact('sale', 'firm', 'pdfPaymentSummary'))
                    ->setPaper('A4', 'portrait');
                $docNo = $this->safeFilename($sale->invoice ?: "Sale-{$id}");
                return ['pdf' => $pdf, 'filename' => "{$docNo}-A4.pdf"];

            case 'sales_return':
                $salesReturn = SalesReturn::with(['customer', 'salesman', 'items.item'])->findOrFail($id);
                $firm = $this->resolveFirm($salesReturn->firm_id);
                $pdf = Pdf::loadView('pdf.sales_return', compact('salesReturn', 'firm'))
                    ->setPaper('A4', 'portrait');
                $docNo = $this->safeFilename($salesReturn->invoice ?: "Sales-Return-{$id}");
                return ['pdf' => $pdf, 'filename' => "{$docNo}-A4.pdf"];

            case 'purchase':
                $purchase = Purchase::with('supplier', 'salesman', 'items.item')->findOrFail($id);
                $firm = $this->resolveFirm($purchase->firm_id);
                $pdf = Pdf::loadView('pdf.purchase', compact('purchase', 'firm'))
                    ->setPaper('A4', 'portrait');
                $docNo = $this->safeFilename($purchase->invoice ?: "Purchase-{$id}");
                return ['pdf' => $pdf, 'filename' => "{$docNo}-A4.pdf"];

            case 'purchase_return':
                $purchaseReturn = PurchaseReturn::with(['supplier', 'salesman', 'items.item'])->findOrFail($id);
                $firm = $this->resolveFirm($purchaseReturn->firm_id);
                $pdf = Pdf::loadView('pdf.purchase_return', compact('purchaseReturn', 'firm'))
                    ->setPaper('A4', 'portrait');
                $docNo = $this->safeFilename($purchaseReturn->invoice ?: "Purchase-Return-{$id}");
                return ['pdf' => $pdf, 'filename' => "{$docNo}-A4.pdf"];

            case 'payment':
                $payment = Payment::with(['account', 'paymentAccount', 'allocations.bill', 'cheque', 'messageLine', 'firm'])->findOrFail($id);
                if ($payment->group_id) {
                    $groupPayments = Payment::with(['account', 'paymentAccount', 'allocations.bill', 'cheque', 'messageLine', 'firm'])
                        ->where('group_id', $payment->group_id)
                        ->get();
                    $pdf = Pdf::loadView('pdf.payment-voucher', [
                        'payment' => $payment,
                        'groupPayments' => $groupPayments,
                        'isCombined' => true,
                    ])->setPaper('A4', 'portrait');
                } else {
                    $pdf = Pdf::loadView('pdf.payment-voucher', compact('payment'))
                        ->setPaper('A4', 'portrait');
                }
                $docNo = $this->safeFilename($payment->voucher_no ?: "Voucher-{$id}");
                return ['pdf' => $pdf, 'filename' => "{$docNo}-A4.pdf"];

            case 'supplier_order':
                $order = SupplierOrder::with(['supplier', 'items.item'])->findOrFail($id);
                $firm = $this->resolveFirm(null);
                $pdf = Pdf::loadView('pdf.supplier_order_a4', compact('order', 'firm'))
                    ->setPaper('A4', 'portrait');
                $docNo = 'ORD-' . str_pad((string) $order->id, 5, '0', STR_PAD_LEFT);
                return ['pdf' => $pdf, 'filename' => "{$docNo}-A4.pdf"];
        }

        throw new InvalidArgumentException("Unsupported slip type: {$type}");
    }

    private function prepareSale(int $id, string $signedPdfUrl, string $downloadPdfUrl): array
    {
        $sale = Sales::with(['customer', 'salesman', 'items.item'])->findOrFail($id);
        $firm = $this->resolveFirm($sale->firm_id);
        $summary = $this->getSalePdfPaymentSummary($sale);

        $docNo = $sale->invoice ?: "SLS-{$sale->id}";
        $dateStr = $this->fmtDate($sale->date);
        $party = $sale->customer;

        $lines = [
            "*" . strtoupper($firm->name ?? 'HARAMAIN TRADERS') . "*",
            "🧾 *SALE INVOICE — {$docNo}*",
            "━━━━━━━━━━━━━━━━━━━━",
            "👤 *Customer:* " . ($party->title ?? 'Walk-in Customer'),
            "📅 *Date:* {$dateStr}",
        ];
        if ($sale->salesman?->name) {
            $lines[] = "🧑 *Salesman:* {$sale->salesman->name}";
        }

        $lines = array_merge($lines, $this->formatItemLines($sale->items));

        $lines[] = "━━━━━━━━━━━━━━━━━━━━";
        $lines[] = "📦 *Items / Qty:* {$sale->items->count()} | " . (int) $sale->items->sum('qty_carton') . "F / " . (int) $sale->items->sum('qty_pcs') . "P";
        if ((float) $sale->discount_total > 0) {
            $lines[] = "🏷️ *Discount:* Rs " . $this->fmtMoney($sale->discount_total);
        }
        if ((float) $sale->extra_discount > 0) {
            $lines[] = "🏷️ *Extra Discount:* Rs " . $this->fmtMoney($sale->extra_discount);
        }
        if ((float) $sale->courier_charges > 0) {
            $lines[] = "🚚 *Courier:* Rs " . $this->fmtMoney($sale->courier_charges);
        }
        $lines[] = "💰 *Net Total:* Rs " . $this->fmtMoney($sale->net_total);

        if ($summary['applied_advance'] > 0.005) {
            $lines[] = "✅ *Advance Adjusted:* Rs " . $this->fmtMoney($summary['applied_advance']);
        }
        if ($summary['cash_received'] > 0.005) {
            $lines[] = "💵 *Cash Received:* Rs " . $this->fmtMoney($summary['cash_received']);
        }

        $remaining = (float) ($sale->remaining_amount ?? 0);
        if ($remaining > 0.005) {
            $lines[] = "📌 *Remaining Balance:* Rs " . $this->fmtMoney($remaining);
        } elseif ($summary['remaining_advance'] > 0.005) {
            $lines[] = "📌 *Advance Available:* -Rs " . $this->fmtMoney($summary['remaining_advance']);
        } else {
            $lines[] = "✅ *Status:* PAID";
        }

        return $this->buildPayload(
            'sale',
            $sale->id,
            $docNo,
            'Sale Invoice',
            $party,
            'Customer',
            $this->appendSlipFooter($lines, $signedPdfUrl, $firm),
            $signedPdfUrl,
            $downloadPdfUrl,
            "/sales/{$sale->id}/pdf?format=big"
        );
    }

    private function prepareSalesReturn(int $id, string $signedPdfUrl, string $downloadPdfUrl): array
    {
        $ret = SalesReturn::with(['customer', 'salesman', 'items.item'])->findOrFail($id);
        $firm = $this->resolveFirm($ret->firm_id);
        $docNo = $ret->invoice ?: "SR-{$ret->id}";
        $party = $ret->customer;

        $lines = [
            "*" . strtoupper($firm->name ?? 'HARAMAIN TRADERS') . "*",
            "↩️ *SALES RETURN SLIP — {$docNo}*",
            "━━━━━━━━━━━━━━━━━━━━",
            "👤 *Customer:* " . ($party->title ?? 'Customer'),
            "📅 *Date:* " . $this->fmtDate($ret->date),
        ];
        if (!empty($ret->original_invoice)) {
            $lines[] = "🔗 *Ref Invoice:* {$ret->original_invoice}";
        }

        $lines = array_merge($lines, $this->formatItemLines($ret->items));

        $lines[] = "━━━━━━━━━━━━━━━━━━━━";
        $lines[] = "📦 *Items / Qty:* {$ret->items->count()} | " . (int) $ret->items->sum('qty_carton') . "F / " . (int) $ret->items->sum('qty_pcs') . "P";
        if ((float) $ret->discount_total > 0) {
            $lines[] = "🏷️ *Discount:* Rs " . $this->fmtMoney($ret->discount_total);
        }
        $lines[] = "💰 *Return Credit Total:* Rs " . $this->fmtMoney($ret->net_total);

        return $this->buildPayload(
            'sales_return',
            $ret->id,
            $docNo,
            'Sales Return',
            $party,
            'Customer',
            $this->appendSlipFooter($lines, $signedPdfUrl, $firm),
            $signedPdfUrl,
            $downloadPdfUrl,
            "/sales-return/{$ret->id}/pdf?format=big"
        );
    }

    private function preparePurchase(int $id, string $signedPdfUrl, string $downloadPdfUrl): array
    {
        $purchase = Purchase::with(['supplier', 'salesman', 'items.item'])->findOrFail($id);
        $firm = $this->resolveFirm($purchase->firm_id);
        $docNo = $purchase->invoice ?: "PUR-{$purchase->id}";
        $party = $purchase->supplier;

        $lines = [
            "*" . strtoupper($firm->name ?? 'HARAMAIN TRADERS') . "*",
            "📥 *PURCHASE SLIP — {$docNo}*",
            "━━━━━━━━━━━━━━━━━━━━",
            "🏭 *Supplier:* " . ($party->title ?? 'Supplier'),
            "📅 *Date:* " . $this->fmtDate($purchase->date),
        ];

        $lines = array_merge($lines, $this->formatItemLines($purchase->items));

        $lines[] = "━━━━━━━━━━━━━━━━━━━━";
        $lines[] = "📦 *Items / Qty:* {$purchase->items->count()} | " . (int) $purchase->items->sum('qty_carton') . "F / " . (int) $purchase->items->sum('qty_pcs') . "P";
        if ((float) $purchase->discount_total > 0) {
            $lines[] = "🏷️ *Discount:* Rs " . $this->fmtMoney($purchase->discount_total);
        }
        $lines[] = "💰 *Net Total:* Rs " . $this->fmtMoney($purchase->net_total);
        if ((float) $purchase->paid_amount > 0) {
            $lines[] = "💵 *Paid:* Rs " . $this->fmtMoney($purchase->paid_amount);
        }
        if ((float) $purchase->remaining_amount > 0) {
            $lines[] = "📌 *Payable Balance:* Rs " . $this->fmtMoney($purchase->remaining_amount);
        }

        return $this->buildPayload(
            'purchase',
            $purchase->id,
            $docNo,
            'Purchase Invoice',
            $party,
            'Supplier',
            $this->appendSlipFooter($lines, $signedPdfUrl, $firm),
            $signedPdfUrl,
            $downloadPdfUrl,
            "/purchase/{$purchase->id}/pdf?format=big"
        );
    }

    private function preparePurchaseReturn(int $id, string $signedPdfUrl, string $downloadPdfUrl): array
    {
        $ret = PurchaseReturn::with(['supplier', 'salesman', 'items.item'])->findOrFail($id);
        $firm = $this->resolveFirm($ret->firm_id);
        $docNo = $ret->invoice ?: "PR-{$ret->id}";
        $party = $ret->supplier;

        $lines = [
            "*" . strtoupper($firm->name ?? 'HARAMAIN TRADERS') . "*",
            "↩️ *PURCHASE RETURN SLIP — {$docNo}*",
            "━━━━━━━━━━━━━━━━━━━━",
            "🏭 *Supplier:* " . ($party->title ?? 'Supplier'),
            "📅 *Date:* " . $this->fmtDate($ret->date),
        ];
        if (!empty($ret->original_invoice)) {
            $lines[] = "🔗 *Ref Invoice:* {$ret->original_invoice}";
        }

        $lines = array_merge($lines, $this->formatItemLines($ret->items));

        $lines[] = "━━━━━━━━━━━━━━━━━━━━";
        $lines[] = "📦 *Items / Qty:* {$ret->items->count()} | " . (int) $ret->items->sum('qty_carton') . "F / " . (int) $ret->items->sum('qty_pcs') . "P";
        if ((float) $ret->discount_total > 0) {
            $lines[] = "🏷️ *Discount:* Rs " . $this->fmtMoney($ret->discount_total);
        }
        $lines[] = "💰 *Return Total:* Rs " . $this->fmtMoney($ret->net_total);

        return $this->buildPayload(
            'purchase_return',
            $ret->id,
            $docNo,
            'Purchase Return',
            $party,
            'Supplier',
            $this->appendSlipFooter($lines, $signedPdfUrl, $firm),
            $signedPdfUrl,
            $downloadPdfUrl,
            "/purchase-return/{$ret->id}/pdf?format=big"
        );
    }

    private function preparePayment(int $id, string $signedPdfUrl, string $downloadPdfUrl): array
    {
        $payment = Payment::with(['account', 'paymentAccount', 'allocations.bill', 'cheque', 'firm'])->findOrFail($id);
        $firm = $this->resolveFirm($payment->firm_id);
        $party = $payment->account;

        $payments = $payment->group_id
            ? Payment::with(['paymentAccount', 'allocations.bill', 'cheque'])->where('group_id', $payment->group_id)->get()
            : collect([$payment]);

        $isReceipt = strtoupper((string) $payment->type) === 'RECEIPT';
        $title = $isReceipt ? 'PAYMENT RECEIPT' : 'PAYMENT VOUCHER';
        $docNo = $payment->voucher_no ?: "VCH-{$payment->id}";
        $totalAmount = (float) $payments->sum('amount');
        $totalDiscount = (float) $payments->sum('discount');

        $lines = [
            "*" . strtoupper($firm->name ?? 'HARAMAIN TRADERS') . "*",
            "💳 *{$title} — {$docNo}*",
            "━━━━━━━━━━━━━━━━━━━━",
            "👤 *Party:* " . ($party->title ?? 'Account'),
            "📅 *Date:* " . $this->fmtDate($payment->date),
            "",
            "*Payment Breakdown:*",
        ];

        foreach ($payments as $idx => $p) {
            $method = $p->payment_method ?: 'Cash';
            $accName = $p->paymentAccount?->title ? " ({$p->paymentAccount->title})" : '';
            $chequeInfo = !empty($p->cheque_no) ? " [Chq #{$p->cheque_no}]" : '';
            $lines[] = ($idx + 1) . ". {$method}{$accName}{$chequeInfo}: Rs " . $this->fmtMoney($p->amount);
        }

        $settledBills = $payments->flatMap(fn($p) => $p->allocations)->filter(fn($a) => !empty($a->bill?->invoice));
        if ($settledBills->isNotEmpty()) {
            $billRefs = $settledBills->pluck('bill.invoice')->unique()->take(8)->implode(', ');
            $lines[] = "🧾 *Bills Adjusted:* {$billRefs}";
        }

        $lines[] = "━━━━━━━━━━━━━━━━━━━━";
        $lines[] = "💰 *Total " . ($isReceipt ? 'Received' : 'Paid') . ":* Rs " . $this->fmtMoney($totalAmount);
        if ($totalDiscount > 0) {
            $lines[] = "🏷️ *Discount / Adj:* Rs " . $this->fmtMoney($totalDiscount);
        }
        if (!empty($payment->remarks)) {
            $lines[] = "📝 *Remarks:* {$payment->remarks}";
        }

        return $this->buildPayload(
            'payment',
            $payment->id,
            $docNo,
            $isReceipt ? 'Payment Receipt' : 'Payment Voucher',
            $party,
            $isReceipt ? 'Customer' : 'Supplier',
            $this->appendSlipFooter($lines, $signedPdfUrl, $firm),
            $signedPdfUrl,
            $downloadPdfUrl,
            "/payments/{$payment->id}/pdf?format=big"
        );
    }

    private function prepareSupplierOrder(int $id, string $signedPdfUrl, string $downloadPdfUrl): array
    {
        $order = SupplierOrder::with(['supplier', 'items.item'])->findOrFail($id);
        $firm = $this->resolveFirm(null);
        $docNo = 'ORD-' . str_pad((string) $order->id, 5, '0', STR_PAD_LEFT);
        $party = $order->supplier;
        $partyRole = ($party && (int) $party->type === 5) ? 'Company' : 'Supplier';

        $lines = [
            "*" . strtoupper($firm->name ?? 'HARAMAIN TRADERS') . "*",
            "📋 *SUPPLIER ORDER — {$docNo}*",
            "━━━━━━━━━━━━━━━━━━━━",
            "🏭 *{$partyRole}:* " . ($party->title ?? 'Supplier'),
            "📅 *Order Date:* " . $this->fmtDate($order->order_date),
        ];

        if ($order->items->isNotEmpty()) {
            $lines[] = "";
            $lines[] = "*Order Items:*";
            $maxItems = 25;
            foreach ($order->items->take($maxItems) as $idx => $item) {
                $title = $item->item->title ?? 'Item';
                $qtyParts = [];
                if ((int) $item->qty_full > 0) $qtyParts[] = (int) $item->qty_full . 'F';
                if ((int) $item->qty_pcs > 0) $qtyParts[] = (int) $item->qty_pcs . 'P';
                $qtyStr = implode('+', $qtyParts) ?: '0';
                $lines[] = ($idx + 1) . ". {$title} — {$qtyStr} × " . $this->fmtMoney($item->net_rate) . " = Rs " . $this->fmtMoney($item->subtotal);
            }
            if ($order->items->count() > $maxItems) {
                $more = $order->items->count() - $maxItems;
                $lines[] = "...+{$more} more items (see full A4 PDF)";
            }
        }

        $lines[] = "━━━━━━━━━━━━━━━━━━━━";
        $lines[] = "📦 *Total Items / Qty:* {$order->items->count()} | " . (int) $order->items->sum('qty_full') . "F / " . (int) $order->items->sum('qty_pcs') . "P";
        if ((float) $order->total_discount > 0) {
            $lines[] = "🏷️ *Discount:* Rs " . $this->fmtMoney($order->total_discount);
        }
        $lines[] = "💰 *Order Amount:* Rs " . $this->fmtMoney($order->total_amount);

        return $this->buildPayload(
            'supplier_order',
            $order->id,
            $docNo,
            'Supplier Order',
            $party,
            $partyRole,
            $this->appendSlipFooter($lines, $signedPdfUrl, $firm),
            $signedPdfUrl,
            $downloadPdfUrl,
            "/admin/supplier-order/{$order->id}/print?format=big"
        );
    }

    private function formatItemLines($items): array
    {
        if (!$items || $items->isEmpty()) {
            return [];
        }

        $lines = ["", "*Items:*"];
        $maxItems = 25;
        foreach ($items->take($maxItems) as $idx => $item) {
            $title = $item->item->title ?? 'Item';
            $qtyParts = [];
            if ((int) ($item->qty_carton ?? 0) > 0) $qtyParts[] = (int) $item->qty_carton . 'F';
            if ((int) ($item->qty_pcs ?? 0) > 0) $qtyParts[] = (int) $item->qty_pcs . 'P';
            $qtyStr = implode('+', $qtyParts) ?: '0';
            $rate = $this->fmtMoney($item->trade_price ?? 0);
            $sub = $this->fmtMoney($item->subtotal ?? 0);
            $lines[] = ($idx + 1) . ". {$title} — {$qtyStr} × {$rate} = Rs {$sub}";
        }

        if ($items->count() > $maxItems) {
            $more = $items->count() - $maxItems;
            $lines[] = "...+{$more} more items (see full A4 PDF)";
        }

        return $lines;
    }

    private function appendSlipFooter(array $lines, string $signedPdfUrl, ?Firm $firm): string
    {
        $lines[] = "";
        $lines[] = "📄 *Download A4 Slip (PDF):*";
        $lines[] = $signedPdfUrl;
        $lines[] = "";
        $supportPhone = $firm->phone ?? '0331 8102001';
        $lines[] = "Thank you for choosing *" . ($firm->name ?? 'Haramain Traders') . "*! 📞 {$supportPhone}";

        return implode("\n", $lines);
    }

    private function buildPayload(
        string $type,
        int $id,
        string $documentNo,
        string $documentLabel,
        ?Account $party,
        string $partyRole,
        string $message,
        string $signedPdfUrl,
        string $downloadPdfUrl,
        string $viewPdfUrl
    ): array {
        $phoneRaw = trim((string) ($party?->mobile ?: $party?->telephone1 ?: ''));
        $phoneWa = $phoneRaw !== '' ? PhoneNormalizer::normalizeWhatsApp($phoneRaw) : null;

        return [
            'type' => $type,
            'id' => $id,
            'document_no' => $documentNo,
            'document_label' => $documentLabel,
            'account_id' => $party?->id,
            'party_name' => $party?->title ?? 'N/A',
            'party_role' => $partyRole,
            'phone_raw' => $phoneRaw,
            'phone_wa' => $phoneWa,
            'message' => $message,
            'signed_pdf_url' => $signedPdfUrl,
            'download_pdf_url' => $downloadPdfUrl,
            'view_pdf_url' => $viewPdfUrl,
            'filename' => $this->safeFilename($documentNo) . '-A4.pdf',
        ];
    }

    private function getSalePdfPaymentSummary(Sales $sale): array
    {
        $advSummary = AdvanceAllocationService::getAppliedAdvanceSummaryForBill(
            Sales::class,
            (int) $sale->id,
            (string) $sale->invoice
        );
        $totalPaid = round((float) ($sale->paid_amount ?? 0), 2);
        $appliedAdvance = min($totalPaid, round((float) ($advSummary['total_applied_advance'] ?? 0), 2));
        $cashReceived = max(0.0, round($totalPaid - $appliedAdvance, 2));

        $remainingAdvance = 0.0;
        if ($sale->customer) {
            $advBreakdown = AdvanceAllocationService::getAvailableAdvanceBreakdown($sale->customer, 'sale');
            $remainingAdvance = round((float) ($advBreakdown['applicable_advance'] ?? 0), 2);
        }

        return [
            'applied_advance' => $appliedAdvance,
            'cash_received' => $cashReceived,
            'remaining_advance' => $remainingAdvance,
        ];
    }

    private function resolveFirm(?int $firmId): ?Firm
    {
        if ($firmId) {
            $firm = Firm::find($firmId);
            if ($firm) {
                return $firm;
            }
        }
        return Firm::where('defult', 1)->first() ?? Firm::first();
    }

    private function fmtDate($date): string
    {
        if (!$date) return date('d M Y');
        return strtoupper(Carbon::parse($date)->format('d M Y'));
    }

    private function fmtMoney($val): string
    {
        $num = (float) ($val ?? 0);
        return fmod($num, 1) == 0 ? number_format($num, 0) : number_format($num, 2);
    }

    private function safeFilename(string $name): string
    {
        return preg_replace('/[^A-Za-z0-9\-_]/', '-', $name) ?: 'Slip';
    }

    private function assertValidType(string $type): void
    {
        if (!in_array($type, self::VALID_TYPES, true)) {
            throw new InvalidArgumentException("Unsupported slip type: {$type}");
        }
    }
}
