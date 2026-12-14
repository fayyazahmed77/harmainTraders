<!DOCTYPE html>
<html>

<head>
    <meta charset="utf-8">
    <title>Supplier Order (Small)</title>
    <style>
        * {
            box-sizing: border-box;
        }

        @page {
            margin: 1mm;
        }

        body {
            font-family: 'DejaVu Sans', sans-serif;
            color: #000;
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
            font-weight: normal;
            letter-spacing: 0.35px;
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
            font-size: 7.5px;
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
            padding: 3px 0.6mm;
            font-size: 9px;
            text-align: left;
        }

        .items-table td {
            padding: 3px 0.6mm;
            font-size: 9.5px;
            vertical-align: top;
            word-wrap: break-word;
        }

        .items-table tbody tr.item-row td {
            padding-top: 3px;
            padding-bottom: 18px;
            border-bottom: 1px dashed #666;
        }

        .items-table tbody tr.item-row:last-child td {
            border-bottom: none;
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
        }

        .total-value {
            float: right;
            width: 35%;
            text-align: right;
            padding-right: 2mm;
            letter-spacing: 0.35px;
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
    $firm = $firm ?? (isset($order->firm) ? $order->firm : null) ?? (isset($order->firm_id) ? \App\Models\Firm::find($order->firm_id) : null) ?? \App\Models\Firm::where('defult', 1)->first() ?? \App\Models\Firm::first();
    $supplier_type_label = (isset($order->supplier) && $order->supplier->type == 5) ? 'Company:' : 'Supplier:';
    $fmtNum = function($num) {
        return fmod((float)$num, 1) == 0 ? number_format((float)$num, 0) : number_format((float)$num, 2);
    };
@endphp

        <!-- Header -->
        <div class="header text-center">
            <div class="brand-name">{{ strtoupper($firm->name ?? 'HARAMAIN TRADERS') }}</div>
            <div class="contact-info">
                Phone No. : {{ $firm->phone ?? '' }} @if(!empty($firm->fax)) &nbsp; Complaint No. : {{ $firm->fax }} @endif
            </div>
        </div>

        <!-- Invoice Bar -->
        <div class="invoice-bar">SUPPLIER ORDER</div>

        <!-- Order & Supplier Info -->
        <div class="info-section">
            <div class="info-row">
                <span class="info-label">{{ $supplier_type_label }}</span>
                <span class="info-value">{{ $order->supplier->title ?? 'N/A' }}</span>
            </div>
            <div class="info-row">
                <span class="info-label">Order #:</span>
                <span class="info-value">ORD-{{ str_pad($order->id, 5, '0', STR_PAD_LEFT) }}</span>
            </div>
            <div class="info-row">
                <span class="info-label">Date:</span>
                <span class="info-value">{{ strtoupper(\Carbon\Carbon::parse($order->order_date)->format('d M Y')) }}</span>
            </div>
            <div class="info-row">
                <span class="info-label">Time:</span>
                <span class="info-value">{{ $order->created_at ? \Carbon\Carbon::parse($order->created_at)->setTimezone('Asia/Karachi')->format('h:i A') : \Carbon\Carbon::now()->setTimezone('Asia/Karachi')->format('h:i A') }}</span>
            </div>
        </div>

        <!-- Table -->
        <table class="items-table">
            <thead>
                <tr>
                    <th style="width: 6%; text-align: center;">F</th>
                    <th style="width: 6%; text-align: center; border-left: 1px solid #000;">P</th>
                    <th style="width: 33%; padding-left: 1mm;">Item(s)</th>
                    <th style="width: 11%; text-align: right; border-left: 1px solid #000; padding-right: 0.6mm;">M.R.P</th>
                    <th style="width: 14%; text-align: right; border-left: 1px solid #000; padding-right: 0.6mm;">Rate</th>
                    <th style="width: 11%; text-align: right; border-left: 1px solid #000; padding-right: 0.6mm;">Disc %</th>
                    <th style="width: 19%; text-align: right; border-left: 1px solid #000; padding-right: 0.6mm;">Amount</th>
                </tr>
            </thead>
            <tbody>
                @foreach($order->items as $item)
                <tr class="item-row">
                    <td class="text-center num">{{ (int)$item->qty_full }}</td>
                    <td class="text-center num" style="border-left: 1px solid #000;">{{ (int)$item->qty_pcs }}</td>
                    <td style="padding-left: 1mm;">{{ $item->item->title ?? 'Unknown Item' }}</td>
                    <td class="text-right num" style="border-left: 1px solid #000; padding-right: 0.6mm;">{{ $fmtNum($item->item->retail ?? 0) }}</td>
                    <td class="text-right num" style="border-left: 1px solid #000; padding-right: 0.6mm;">{{ $fmtNum($item->rate ?? $item->net_rate) }}</td>
                    <td class="text-right num" style="border-left: 1px solid #000; padding-right: 0.6mm;">{{ (float)($item->discount_percent ?? 0) > 0 ? $fmtNum($item->discount_percent) . '%' : '0%' }}</td>
                    <td class="text-right num" style="border-left: 1px solid #000; padding-right: 0.6mm;">{{ $fmtNum($item->subtotal) }}</td>
                </tr>
                @endforeach
                @if($order->items->isEmpty())
                <tr>
                    <td colspan="7" class="text-center">No items found.</td>
                </tr>
                @endif
            </tbody>
        </table>

        <!-- Totals -->
        <div class="totals-section border-top">
            @php
            $totalF = $order->items->sum('qty_full');
            $totalP = $order->items->sum('qty_pcs');
            @endphp
            <div class="total-row clearfix bold">
                <span class="total-label text-left">Total Items / Qty :</span>
                <span class="total-value">{{ $order->items->count() }} / {{ $totalF }}F+{{ $totalP }}P</span>
            </div>

            @if($order->total_discount > 0)
            <div class="total-row clearfix">
                <span class="total-label">Total Discount :-</span>
                <span class="total-value">{{ $fmtNum($order->total_discount) }}</span>
            </div>
            @endif

            <div class="dashed-bottom" style="margin: 2px 0;"></div>

            <div class="total-row clearfix bold total-highlight">
                <span class="total-label">Net Amount :-</span>
                <span class="total-value">Rs {{ $fmtNum($order->total_amount) }}</span>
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
            <div style="font-size: 7.5px; color: #0a0a0aff; margin-top: 4px; letter-spacing: 0.3px;">
                Design &amp; Develop by <strong>AISH TYCOONS</strong> <span style="font-family: DejaVu Sans, serif; font-size: 10px;">&#9829;</span>
            </div>
        </div>
    </div>
</body>

</html>
