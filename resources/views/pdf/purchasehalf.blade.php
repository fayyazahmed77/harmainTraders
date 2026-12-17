<!DOCTYPE html>
<html>

<head>
    <meta charset="utf-8">
    <title>Purchase Invoice (Small)</title>
    <style>
        * {
            box-sizing: border-box;
        }

        @page {
            margin: 1mm;
        }

        body {
            font-family: 'DejaVu Sans', sans-serif;
            color: #000000;
            font-size: 10.5px;
            margin: 0;
            padding: 0;
            line-height: 1.35;
        }

        .receipt-wrapper {
            width: 70mm;
            /* Balanced width on 80mm thermal paper while keeping safe print-head margins */
            margin: 0 auto;
            padding-right: 0mm;
        }

        .num {
            font-family: 'DejaVu Sans', sans-serif;
            font-size: 10px;
            font-weight: bold;
            color: #000000;
            letter-spacing: 0.2px;
            white-space: nowrap;
        }

        .text-center {
            text-align: center;
        }

        .text-right {
            text-align: right;
        }

        .text-left {
            text-align: left;
        }

        .bold {
            font-weight: bold;
        }

        .header {
            margin-bottom: 5px;
        }

        .brand-name {
            font-size: 16px;
            font-weight: bold;
            text-transform: uppercase;
        }

        .contact-info {
            font-size: 8.5px;
            color: #000000;
            font-weight: bold;
            margin-bottom: 5px;
            letter-spacing: 0.05px;
            white-space: nowrap;
        }

        .invoice-bar {
            border: 1px dashed #000;
            color: #000;
            text-align: center;
            font-size: 11px;
            font-weight: bold;
            padding: 2px 0;
            text-transform: uppercase;
            margin-bottom: 5px;
            width: 100%;
        }

        .info-section {
            display: table;
            width: 100%;
            margin-bottom: 5px;
            font-size: 9.5px;
        }

        .info-row {
            display: table-row;
        }

        .info-label {
            display: table-cell;
            width: 68px;
            padding-bottom: 2px;
            padding-right: 4px;
            color: #000;
            font-weight: bold;
            white-space: nowrap;
            vertical-align: top;
        }

        .info-value {
            display: table-cell;
            padding-bottom: 2px;
            font-weight: bold;
            letter-spacing: 0.25px;
            vertical-align: top;
        }

        .items-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 5px;
        }

        .items-table thead {
            display: table-header-group;
        }

        .items-table tr {
            page-break-inside: avoid;
        }

        .items-table th {
            border-bottom: 1px solid #000;
            padding: 3px 0.8mm;
            font-size: 9px;
            text-align: left;
        }

        .w-bonus {
            width: 25%;
        }

        .w-normal {
            width: 34%;
        }

        .items-table td {
            padding: 3px 0.8mm;
            font-size: 9.5px;
            color: #000000;
            font-weight: bold;
            vertical-align: top;
            word-wrap: break-word;
        }

        .border-top {
            border-top: 1px solid #000;
        }

        .border-bottom {
            border-bottom: 1px solid #000;
        }

        .dashed-bottom {
            border-bottom: 1px dashed #000;
        }

        .totals-section {
            width: 100%;
            font-size: 10.5px;
            line-height: 1.45;
            page-break-inside: avoid;
        }

        .total-row {
            margin-bottom: 2px;
        }

        .total-label {
            float: left;
            width: 63%;
            text-align: right;
            padding-right: 5px;
            color: #000000;
            font-weight: bold;
        }

        .total-value {
            float: right;
            width: 35%;
            text-align: right;
            padding-right: 2mm;
            color: #000000;
            font-weight: bold;
            letter-spacing: 0.2px;
            white-space: nowrap;
        }

        .total-highlight {
            font-size: 11.5px;
            font-weight: bold;
        }

        .footer-text {
            font-size: 9px;
            margin-top: 10px;
            color: #000;
            font-weight: bold;
        }

        .clearfix::after {
            content: "";
            clear: both;
            display: table;
        }
    </style>
</head>

<body>

    <div class="receipt-wrapper">
@php
    $firm = $firm ?? (isset($purchase->firm) ? $purchase->firm : null) ?? (isset($purchase->firm_id) ? \App\Models\Firm::find($purchase->firm_id) : null) ?? \App\Models\Firm::where('defult', 1)->first() ?? \App\Models\Firm::first();
@endphp

        <!-- Header -->
        <div class="header text-center">
            <div class="brand-name">{{ strtoupper($firm->name ?? 'HARAMAIN TRADERS') }}</div>
            <div class="contact-info">
                Phone No. : {{ $firm->phone ?? '' }} @if(!empty($firm->fax)) &nbsp; Complaint No. : {{ $firm->fax }} @endif
            </div>
        </div>

        <!-- Invoice Bar -->
        <div class="invoice-bar">PURCHASE ESTIMATE</div>

        <!-- Supplier Info -->
        <div class="info-section">
            <div class="info-row">
                <span class="info-label">Supplier:</span>
                <span class="info-value">{{ $purchase->supplier->title }}</span>
            </div>
            <div class="info-row">
                <span class="info-label">Address:</span>
                <span class="info-value">{{ $purchase->supplier->address1 ?? 'N/A' }}</span>
            </div>
            <div class="info-row">
                <span class="info-label">Date:</span>
                <span class="info-value">{{ strtoupper(\Carbon\Carbon::parse($purchase->date)->format('d M Y')) }}</span>
            </div>
            <div class="info-row">
                <span class="info-label">Time:</span>
                <span class="info-value">{{ $purchase->created_at ? \Carbon\Carbon::parse($purchase->created_at)->setTimezone('Asia/Karachi')->format('h:i A') : \Carbon\Carbon::now()->setTimezone('Asia/Karachi')->format('h:i A') }}</span>
            </div>
            <div class="info-row">
                <span class="info-label">Invoice #:</span>
                <span class="info-value">{{ $purchase->invoice }}</span>
            </div>
        </div>

        <!-- Table -->
        @php
        $hasBonus = $purchase->items->sum('bonus_qty_carton') > 0 || $purchase->items->sum('bonus_qty_pcs') > 0;
        @endphp
        <table class="items-table">
            <thead>
                <tr class="border-top border-bottom">
                    <th style="width: 6%; text-align: center; border-left: 1px solid #000;">F</th>
                    <th style="width: 6%; text-align: center; border-left: 1px solid #000;">P</th>
                    @if($hasBonus)
                    <th style="width: 9%; text-align: center; border-left: 1px solid #000;">Bns</th>
                    @endif
                    <th class="{{ $hasBonus ? 'w-bonus' : 'w-normal' }}" style="border-left: 1px solid #000; padding-left: 1mm;">Item(s)</th>
                    <th style="width: 11%; text-align: right; border-left: 1px solid #000; padding-right: 1mm;">MRP</th>
                    <th style="width: 14%; text-align: right; border-left: 1px solid #000; padding-right: 1mm;">Rate</th>
                    <th style="width: 11%; text-align: right; border-left: 1px solid #000; padding-right: 1mm;">Disc</th>
                    <th style="width: 18%; text-align: right; border-left: 1px solid #000; padding-right: 1mm; border-right: 1px solid #000;">Amount</th>
                </tr>
            </thead>
            <tbody>
                @foreach($purchase->items as $item)
                @php
                $subtotal_gross = $item->subtotal;
                $disc_percent = $subtotal_gross > 0 ? ($item->discount / $subtotal_gross) * 100 : 0;
                $bonusText = '';
                if (($item->bonus_qty_carton ?? 0) > 0) $bonusText .= number_format($item->bonus_qty_carton, 0).'B ';
                if (($item->bonus_qty_pcs ?? 0) > 0) $bonusText .= number_format($item->bonus_qty_pcs, 0).'P';
                @endphp
                <tr>
                    <td class="text-center num" style="border-left: 1px solid #000;">{{ (int)$item->qty_carton }}</td>
                    <td class="text-center num" style="border-left: 1px solid #000;">{{ (int)$item->qty_pcs }}</td>
                    @if($hasBonus)
                    <td class="text-center num" style="border-left: 1px solid #000;">{{ $bonusText ?: '-' }}</td>
                    @endif
                    <td style="border-left: 1px solid #000; padding: 3px 1mm;">{{ $item->item->title }}</td>
                    <td class="text-right num" style="border-left: 1px solid #000; padding-right: 1mm;">{{ format_rate($item->item->retail ?? $item->retail_price ?? 0) }}</td>
                    <td class="text-right num" style="border-left: 1px solid #000; padding-right: 1mm;">{{ format_rate($item->trade_price) }}</td>
                    <td class="text-right num" style="border-left: 1px solid #000; padding-right: 1mm;">{{ \App\Support\AmountFormatter::discountPercent($item->discount, $subtotal_gross) }}</td>
                    <td class="text-right num" style="border-left: 1px solid #000; padding-right: 1mm; border-right: 1px solid #000;">{{ \App\Support\AmountFormatter::format($item->subtotal - $item->discount) }}</td>
                </tr>
                @endforeach
            </tbody>
        </table>

        <!-- Totals -->
        <div class="totals-section border-top">
            <div class="total-row clearfix bold">
                <span class="total-label text-left">Total Items / Quantity :</span>
                <span class="total-value">{{ $purchase->items->count() }} / {{ $purchase->items->sum('total_pcs') }}</span>
            </div>

            

            <div class="total-row clearfix">
                <span class="total-label">Courier Charges :-</span>
                <span class="total-value">{{ number_format($purchase->courier_charges ?? 0, 0) }}</span>
            </div>

            @if($purchase->discount_total > 0)
            <div class="total-row clearfix">
                <span class="total-label">Discount :-</span>
                <span class="total-value">{{ number_format($purchase->discount_total, 0) }}</span>
            </div>
            @endif

            @if(($purchase->extra_discount ?? 0) > 0)
            <div class="total-row clearfix">
                <span class="total-label">Extra Discount :-</span>
                <span class="total-value">{{ number_format($purchase->extra_discount, 0) }}</span>
            </div>
            @endif

            @php
            $invoice_total = max(0, $purchase->net_total - $purchase->extra_discount);
            $supplier_bal = (float)($purchase->supplier->current_balance ?? 0);
            $paid = (float)($purchase->paid_amount ?? 0);
            $prev_balance = $supplier_bal - $invoice_total + $paid;
            @endphp

            <div class="total-row clearfix bold total-highlight">
                <span class="total-label">Total Bill :-</span>
                <span class="total-value">{{ number_format($invoice_total, 0) }}</span>
            </div>

            <div class="total-row clearfix">
                <span class="total-label">Previous Balance :-</span>
                <span class="total-value">{{ number_format($prev_balance, 0) }}</span>
            </div>

            <div class="dashed-bottom" style="margin: 2px 0;"></div>

            <div class="total-row clearfix bold total-highlight">
                <span class="total-label">Total Balance :-</span>
                <span class="total-value">{{ number_format($invoice_total + $prev_balance, 0) }}</span>
            </div>

            <div class="total-row clearfix">
                <span class="total-label">Paid Amount :-</span>
                <span class="total-value">{{ number_format($paid, 0) }}</span>
            </div>

            <div class="dashed-bottom" style="margin: 2px 0;"></div>

            <div class="total-row clearfix bold total-highlight">
                <span class="total-label">Net Payable :</span>
                <span class="total-value">{{ number_format($invoice_total + $prev_balance - $paid, 0) }}</span>
            </div>
        </div>

        <!-- Footer -->
        <div class="footer-text text-center">
            <div style="border-top: 1px dashed #000; margin: 6px 0;"></div>
            <div style="font-size: 9px; color: #000; margin-bottom: 2px; letter-spacing: 0.25px;">
                Phone: {{ $firm->phone ?? '' }} 
            </div>
            <div style="font-size: 9px; font-weight: bold; color: #000;">
                Thank you for choosing {{ $firm->name ?? 'us' }}.
            </div>
            <div style="font-size: 7.5px; color: #000000; margin-top: 0px; letter-spacing: 0.3px;">
                Developed by <strong>AISH TYCOONS</strong> <span style="font-family: DejaVu Sans, sans-serif; color: #e11d48; font-size: 9px;">&#9829;</span> Call 0345-2800819
            </div>
        </div>
    </div>
</body>

</html>