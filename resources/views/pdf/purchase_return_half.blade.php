<!DOCTYPE html>
<html>

<head>
    <meta charset="utf-8">
    <title>Purchase Return Debit Note (Small)</title>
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
            width: 78px;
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
            width: 31%;
        }

        .w-normal {
            width: 41%;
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
    $firm = $firm ?? (isset($purchaseReturn->firm) ? $purchaseReturn->firm : null) ?? (isset($purchaseReturn->firm_id) ? \App\Models\Firm::find($purchaseReturn->firm_id) : null) ?? \App\Models\Firm::where('defult', 1)->first() ?? \App\Models\Firm::first();
@endphp

        <!-- Header -->
        <div class="header text-center">
            <div class="brand-name">{{ strtoupper($firm->name ?? 'HARAMAIN TRADERS') }}</div>
            <div class="contact-info">
                Phone No. : {{ $firm->phone ?? '' }} @if(!empty($firm->fax)) &nbsp; Complaint No. : {{ $firm->fax }} @endif
            </div>
        </div>

        <!-- Invoice Bar -->
        <div class="invoice-bar">PURCHASE RETURN</div>

        <!-- Return Info -->
        <div class="info-section">
            <div class="info-row">
                <span class="info-label">Supplier:</span>
                <span class="info-value">{{ $purchaseReturn->supplier->title }}</span>
            </div>
            <div class="info-row">
                <span class="info-label">Address:</span>
                <span class="info-value">{{ $purchaseReturn->supplier->address1 ?? 'N/A' }}</span>
            </div>
            <div class="info-row">
                <span class="info-label">Voucher No:</span>
                <span class="info-value">{{ $purchaseReturn->invoice }}</span>
            </div>
            <div class="info-row">
                <span class="info-label">Ref Invoice:</span>
                <span class="info-value">{{ $purchaseReturn->original_invoice }}</span>
            </div>
            <div class="info-row">
                <span class="info-label">Date/Time:</span>
                <span class="info-value">{{ strtoupper(\Carbon\Carbon::parse($purchaseReturn->date)->format('d M Y')) }} {{ $purchaseReturn->created_at ? \Carbon\Carbon::parse($purchaseReturn->created_at)->setTimezone('Asia/Karachi')->format('h:i A') : \Carbon\Carbon::parse($purchaseReturn->date)->format('h:i A') }}</span>
            </div>
            <div class="info-row">
                <span class="info-label">Officer:</span>
                <span class="info-value">{{ $purchaseReturn->salesman->name ?? 'Standard' }}</span>
            </div>
        </div>

        <!-- Table -->
        @php
        $hasBonus = $purchaseReturn->items->sum('bonus_qty_carton') > 0 || $purchaseReturn->items->sum('bonus_qty_pcs') > 0;
        @endphp
        <table class="items-table">
            <thead>
                <tr class="border-top border-bottom">
                    <th style="width: 7%; text-align: center; border-left: 1px solid #000;">F</th>
                    <th style="width: 7%; text-align: center; border-left: 1px solid #000;">P</th>
                    @if($hasBonus)
                    <th style="width: 10%; text-align: center; border-left: 1px solid #000;">Bns</th>
                    @endif
                    <th class="{{ $hasBonus ? 'w-bonus' : 'w-normal' }}" style="border-left: 1px solid #000; padding-left: 1mm;">Item(s)</th>
                    <th style="width: 15%; text-align: right; border-left: 1px solid #000; padding-right: 1mm;">Rate</th>
                    <th style="width: 11%; text-align: right; border-left: 1px solid #000; padding-right: 1mm;">Disc</th>
                    <th style="width: 19%; text-align: right; border-left: 1px solid #000; padding-right: 1mm; border-right: 1px solid #000;">Amount</th>
                </tr>
            </thead>
            <tbody>
                @foreach($purchaseReturn->items as $item)
                @php
                $base = (float)$item->subtotal - (float)($item->gst_amount ?? 0);
                $discBase = $base + (float)$item->discount;
                $bonusText = '';
                if ($item->bonus_qty_carton > 0) $bonusText .= number_format($item->bonus_qty_carton,0).'B ';
                if ($item->bonus_qty_pcs > 0) $bonusText .= number_format($item->bonus_qty_pcs,0).'P';
                @endphp
                <tr>
                    <td class="text-center num" style="border-left: 1px solid #000;">{{ (int)$item->qty_carton }}</td>
                    <td class="text-center num" style="border-left: 1px solid #000;">{{ (int)$item->qty_pcs }}</td>
                    @if($hasBonus)
                    <td class="text-center num" style="border-left: 1px solid #000;">{{ $bonusText ?: '-' }}</td>
                    @endif
                    <td style="border-left: 1px solid #000; padding: 3px 1mm;">{{ $item->item->title }}</td>
                    <td class="text-right num" style="border-left: 1px solid #000; padding-right: 1mm;">{{ format_rate($item->trade_price) }}</td>
                    <td class="text-right num" style="border-left: 1px solid #000; padding-right: 1mm;">{{ \App\Support\AmountFormatter::discountPercent($item->discount, $discBase) }}</td>
                    <td class="text-right num" style="border-left: 1px solid #000; padding-right: 1mm; border-right: 1px solid #000;">{{ \App\Support\AmountFormatter::format($item->subtotal) }}</td>
                </tr>
                @endforeach
            </tbody>
        </table>

        <!-- Totals -->
        <div class="totals-section border-top">
          
            <div class="total-row clearfix bold total-highlight">
                <span class="total-label">Net Return Amount :-</span>
                <span class="total-value">{{ number_format($purchaseReturn->net_total - $purchaseReturn->extra_discount, 0) }}</span>
            </div>

            <div class="total-row clearfix">
                <span class="total-label">Previous Balance :-</span>
                <span class="total-value">{{ number_format($purchaseReturn->previous_balance, 0) }}</span>
            </div>

            <div class="dashed-bottom" style="margin: 2px 0;"></div>

            <div class="total-row clearfix bold total-highlight">
                <span class="total-label">Total Balance :-</span>
                <span class="total-value">{{ \App\Support\AmountFormatter::format($purchaseReturn->previous_balance - ($purchaseReturn->net_total - $purchaseReturn->extra_discount)) }}</span>
            </div>

            <div class="total-row clearfix">
                <span class="total-label">Cash Received :-</span>
                <span class="total-value">{{ number_format($purchaseReturn->paid_amount, 0) }}</span>
            </div>

            <div class="dashed-bottom" style="margin: 2px 0;"></div>

            <div class="total-row clearfix bold total-highlight">
                <span class="total-label">Net Outstanding :</span>
                <span class="total-value">{{ \App\Support\AmountFormatter::format($purchaseReturn->previous_balance - ($purchaseReturn->net_total - $purchaseReturn->extra_discount) + $purchaseReturn->paid_amount) }}</span>
            </div>
        </div>

        @if($purchaseReturn->remarks)
        <div class="dashed-bottom" style="margin: 2px 0;"></div>
        <div style="font-size: 8px; color: #000000; font-style: italic; margin-top: 2px;">
            Remarks: {{ $purchaseReturn->remarks }}
        </div>
        @endif

        <!-- Footer -->
        <div class="footer-text text-center">
            <div style="border-top: 1px dashed #000; margin: 6px 0;"></div>
            <div style="font-size: 9px; color: #000; margin-bottom: 2px; letter-spacing: 0.25px;">
                Phone: {{ $firm->phone ?? '' }}@if(!empty($firm->email)) &nbsp;&middot;&nbsp; Email: {{ $firm->email }}@endif
            </div>
            <div style="font-size: 9px; font-weight: bold; color: #000; margin-bottom: 2px;">
                This is a computer-generated receipt.
            </div>
            <div style="font-size: 9px; font-weight: bold; color: #000;">
                Thank you for choosing {{ $firm->name ?? 'us' }}.
            </div>
            <div style="font-size: 7.5px; color: #000; margin-top: 4px; letter-spacing: 0.3px;">
                Developed by <strong>Aish Tycoons</strong> <span style="font-family: DejaVu Sans, sans-serif; color: #e11d48; font-size: 9px;">&#9829;</span> Call 0345-2800819
            </div>
        </div>
    </div>
</body>

</html>
