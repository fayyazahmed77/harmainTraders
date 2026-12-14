@php
$logo_path = storage_path('app/public/img/favicon.png');
if (!file_exists($logo_path)) {
$logo_path = public_path('storage/img/favicon.png');
}

$logo_base64 = "";
if (file_exists($logo_path)) {
$logo_data = file_get_contents($logo_path);
$logo_type = pathinfo($logo_path, PATHINFO_EXTENSION);
$logo_base64 = 'data:image/' . $logo_type . ';base64,' . base64_encode($logo_data);
}

// Firm Logo Base64
$firm_logo_base64 = "";
if (isset($firm) && $firm->logo) {
$f_path = storage_path('app/public/' . $firm->logo);
if (file_exists($f_path)) {
$f_data = file_get_contents($f_path);
$f_type = pathinfo($f_path, PATHINFO_EXTENSION);
$firm_logo_base64 = 'data:image/' . $f_type . ';base64,' . base64_encode($f_data);
}
}
@endphp
<!DOCTYPE html>
<html>

<head>
    <meta charset="utf-8">
    <title>Sale Invoice</title>
    <style>
        * {
            box-sizing: border-box;
        }

        @page {
            margin: 0.3cm;
        }

        body {
            font-family: 'Helvetica', 'Arial', sans-serif;
            color: #000;
            font-size: 10px;
            margin: 0;
            padding: 0;
        }

        /* Padding wrappers */
        .content-padding {
            padding: 0 5px;
        }

        .top-section {
            padding-top: 2px;
            padding-bottom: 1px;
        }

        /* Logo Styles */
        .logo-icon {
            display: inline-block;
            vertical-align: middle;
            width: 30px;
            height: 30px;
            /* Dark Icon */
            border-radius: 8px;
            margin-right: 15px;
            text-align: center;
            line-height: 35px;
            color: white;
            font-weight: bold;
            font-size: 20px;
        }

        .brand-text {
            display: inline-block;
            vertical-align: middle;
        }

        .brand-name {
            font-size: 14px;
            font-weight: bold;
            color: #444;
            line-height: 1;
        }

        .brand-tagline {
            font-size: 7px;
            color: #555;
            letter-spacing: 1px;
            text-transform: uppercase;
            margin-top: 1px;
        }

        /* Top Right Contact */
        .header-contact {
            float: right;
            text-align: right;
            vertical-align: middle;
            padding-top: 2px;
        }

        .contact-item {
            font-size: 10px;
            font-weight: bold;
            color: #000;
            /* Was Brand Color */
            margin-bottom: 1px;
        }

        /* Banner Row */
        .banner-row {
            width: 100%;
            margin-bottom: 3px;
            margin-top: 2px;
            overflow: hidden;
            /* Clear floats */
        }

        .banner-table {
            width: 100%;
            border-collapse: collapse;
        }

        .left-bar-cell {
            width: 65%;
            vertical-align: middle;
        }

        .left-orange-bar {
            border-bottom: 1px dashed #000;
            height: 1px;
            width: 100%;
        }

        .right-invoice-cell {
            width: 35%;
            vertical-align: middle;
            text-align: right;
        }

        .invoice-title-table {
            width: 100%;
            border-collapse: collapse;
        }

        .invoice-text {
            font-size: 16px;
            color: #000;
            text-transform: uppercase;
            font-weight: bold;
            font-style: normal;
            text-align: right;
            padding-right: 25px;
            letter-spacing: normal;
            line-height: 1.3;
            font-family: 'Helvetica', 'Arial', sans-serif !important;
        }

        .right-orange-block {
            border-bottom: 1px dashed #000;
            width: 50px;
            height: 1px;
        }

        /* Info Section */
        .info-section {
            margin-bottom: 3px;
        }

        .invoice-to-wrapper {
            width: 55%;
            float: left;
        }

        .invoice-details-wrapper {
            width: 40%;
            float: right;
            text-align: right;
        }

        .label-title {
            font-size: 12px;
            font-weight: bold;
            color: #555;
            margin-bottom: 1px;
        }

        .customer-name {
            font-size: 12px;
            font-weight: bold;
            color: #222;
            margin-bottom: 1px;
        }

        .customer-address {
            color: #555;
            font-size: 10px;
            line-height: 1.2;
            max-width: 300px;
        }

        .details-table {
            width: 100%;
            text-align: right;
            border-collapse: collapse;
        }

        .detail-label-cell {
            padding-bottom: 1px;
            font-weight: bold;
            color: #444;
            font-size: 10px;
            padding-right: 15px;
        }

        .detail-value-cell {
            padding-bottom: 1px;
            font-weight: bold;
            color: #222;
            font-size: 10px;
        }

        /* Items Section */
        .items-section {
            margin-bottom: 2px;
            border: 1px dashed #000;
        }

        .items-table {
            width: 100%;
            border-collapse: collapse;
        }

        .items-table th {
            background-color: transparent;
            /* Removed Dark Header */
            color: #000;
            padding: 2px 2px;
            /* Further Reduced Padding */
            text-align: center;
            font-weight: bold;
            font-size: 9px;
            text-transform: capitalize;
            border-bottom: 1px dashed #000;
            border-right: 1px dashed #000;
        }

        /* Remove border-right from the actual last column only */
        .items-table th.no-right-border {
            border-right: none;
        }

        .items-table td {
            padding: 2px 3px;
            color: #000;
            font-size: 10px;
            border-right: 1px dashed #000;
            text-align: center;
            border-bottom: 1px dashed #000;
        }

        .items-table td:last-child {
            border-right: none;
        }

        .text-left {
            text-align: left !important;
        }

        .text-right {
            text-align: right !important;
        }

        .text-center {
            text-align: center !important;
        }

        /* Footer Section */
        .footer-section {
            margin-top: 1px;
            color: #000;
        }

        .footer-left {
            width: 30%;
            float: left;
            padding-top: 3px;
        }

        .footer-center {
            width: 30%;
            float: left;
            text-align: center;
            padding-top: 3px;
        }

        .footer-right {
            width: 40%;
            float: right;
            text-align: right;
        }

        .footer-totals-table {
            width: 100%;
            border-collapse: collapse;
        }

        .footer-totals-table td {
            padding: 1px 0;
            font-size: 10px;
            font-weight: bold;
            color: #222;
        }

        .footer-totals-table .label {
            text-align: right;
            padding-right: 10px;
        }

        .footer-totals-table .value {
            text-align: right;
            width: 120px;
        }

        .auth-sign-line {
            margin-top: 20px;
            border-top: 1px dashed #000;
            width: 200px;
            text-align: center;
            padding-top: 3px;
            font-weight: bold;
            font-size: 10px;
        }

        .bottom-bar {
            position: fixed;
            bottom: 40px;
            left: 50px;
            right: 0;
        }

        .bottom-line {
            height: 1px;
            border-bottom: 1px dashed #000;
            width: 65%;
            float: left;
        }

        .bottom-right-line {
            height: 1px;
            border-bottom: 1px dashed #000;
            width: 20%;
            float: right;
            margin-right: -50px;
            margin-right: 0;
        }

        .bottom-info {
            position: fixed;
            bottom: 15px;
            left: 50px;
            font-weight: bold;
            color: #555;
            font-size: 12px;
            letter-spacing: 1px;
        }

        .clearfix::after {
            content: "";
            clear: both;
            display: table;
        }

        /* Watermark Styles */
        .watermark-container {
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%) rotate(-45deg);
            opacity: 0.1;
            z-index: -1000;
            width: 80%;
            text-align: center;
        }

        .watermark-container img {
            width: 450px;
            height: auto;
        }
    </style>
</head>

<body>
@php
    $firm = $firm ?? (isset($sale->firm) ? $sale->firm : null) ?? (isset($sale->firm_id) ? \App\Models\Firm::find($sale->firm_id) : null) ?? \App\Models\Firm::where('defult', 1)->first() ?? \App\Models\Firm::first();
@endphp
    @if($firm)
    @if($firm->name == 'Haramain Traders')
    <div class="watermark-container">
        <img src="{{ $logo_base64 }}" alt="watermark">
    </div>
    @endif

    <div class="top-section content-padding clearfix">
        <div style="float: left; width: 60%;">
            @if($firm->name == 'Haramain Traders')
            <div class="logo-section">
                <div class="logo-icon"><img src="{{ $logo_base64 }}" width="35" height="35"></div>
                <div class="brand-text">
                    <div class="brand-name">Haramain <span style="color:#000">Traders</span></div>
                    <div class="brand-tagline">Wholesale <span style="color:#000">&</span> Supply Chain</div>
                </div>
            </div>
            @else
            <div class="logo-section">
                @if($firm_logo_base64)
                <div class="logo-icon">
                    <img src="{{ $firm_logo_base64 }}" style="max-height: 35px; width: auto; margin-left: 70px;">
                </div>
                @else
                <div class="brand-text">
                    <div class="brand-name">{{ $firm->name }}</div>
                    <div class="brand-tagline">{{ $firm->business }}</div>
                </div>
                @endif
            </div>
            @endif
        </div>
        <div class="header-contact" style="width: 40%;">
            <div class="contact-item">Sales Team : {{ $firm->phone }}</div>
            <div class="contact-item">Complaint No : {{ $firm->fax }}</div>
        </div>
    </div>
    @endif

    <!-- Banner Row (Centered Title) -->
    <div class="banner-row">
        <table class="banner-table">
            <tr>
                <td style="width: 35%; vertical-align: middle;">
                    <div style="border-bottom: 1px dashed #000; width: 100%;"></div>
                </td>
                <td style="text-align: center; vertical-align: middle; padding: 0 15px;">
                    <div class="invoice-text" style="padding-right: 0; text-align: center; font-family: 'Helvetica', 'Arial', sans-serif; font-weight: bold; font-style: normal; color: #000; letter-spacing: normal;">ESTIMATE</div>
                </td>
                <td style="width: 35%; vertical-align: middle;">
                    <div style="border-bottom: 1px dashed #000; width: 100%;"></div>
                </td>
            </tr>
        </table>
    </div>

    <div class="content-padding">

        <!-- Info Section -->
        <div class="info-section clearfix">
            <div class="invoice-to-wrapper">
                <div class="customer-name">Name : {{ $sale->customer->title }}</div>
                <div class="customer-address">
                    Address : {{ $sale->customer->address1 ?? 'Address not available' }}
                </div>
                <div class="customer-address" style="font-weight: bold; color: #222; margin-top: 2px;">
                    Invoice No : {{ $sale->invoice }}
                </div>
            </div>
            <div class="invoice-details-wrapper">
                <table class="details-table" align="right">
                    <tr>
                        <td class="detail-label-cell">Invoice Time :</td>
                        <td class="detail-value-cell">{{ $sale->created_at ? \Carbon\Carbon::parse($sale->created_at)->setTimezone('Asia/Karachi')->format('h:i A') : \Carbon\Carbon::now()->setTimezone('Asia/Karachi')->format('h:i A') }}</td>
                    </tr>
                    <tr>
                        <td class="detail-label-cell">Invoice Date :</td>
                        <td class="detail-value-cell">{{ strtoupper(\Carbon\Carbon::parse($sale->date)->format('d M y')) }}</td>
                    </tr>
                    <tr>
                        <td class="detail-label-cell">Due Date :</td>
                        <td class="detail-value-cell">{{ strtoupper(\Carbon\Carbon::parse($sale->date)->addDays((int)($sale->customer->aging_days ?? 0))->format('d M y')) }}</td>
                    </tr>
                </table>
            </div>
        </div>

        <!-- Items Section -->
        <div class="items-section">
            <table class="items-table">
                @php
                $hasBonus = $sale->items->sum('bonus_qty_carton') > 0 || $sale->items->sum('bonus_qty_pcs') > 0;
                @endphp
                <thead>
                    <tr>
                        <th colspan="2" style="border-bottom: 1px dashed #000;">Quantity</th>
                        <th rowspan="2" class="text-left" style="width: 35%; margin-left: 5px;">Description Of Goods</th>
                        <th rowspan="2">Retail</th>
                        <th rowspan="2">Rate</th>
                        <th rowspan="2">Disc %</th>
                        <th rowspan="2">After Disc</th>
                        <th rowspan="2" class="no-right-border text-right">Net Amount</th>
                    </tr>
                    <tr>
                        <th style="width: 50px; border-top: 1px dashed #000;">Box</th>
                        <th style="width: 50px; border-top: 1px dashed #000;">Pcs</th>
                    </tr>
                </thead>
                <tbody>
                    @foreach($sale->items as $item)
                    @php
                    // Calculations
                    $subtotal_gross = $item->subtotal; // Subtotal stores (Full * Rate) + (Pcs * Rate/Packing)

                    $disc_percent = 0;
                    if($subtotal_gross > 0) {
                    $disc_percent = ($item->discount / $subtotal_gross) * 100;
                    }

                    // Rate after discount
                    $after_disc_rate = $item->trade_price * (1 - ($disc_percent / 100));
                    @endphp
                    <tr>
                        <td>
                            {{ (int)$item->qty_carton }}
                            @if($item->bonus_qty_carton > 0)
                               <span style="color: #666; font-size: 8px;">+ {{ (int)$item->bonus_qty_carton }}</span>
                            @endif
                        </td>
                        <td>
                            {{ (int)$item->qty_pcs }}
                            @if($item->bonus_qty_pcs > 0)
                               <span style="color: #666; font-size: 8px;">+ {{ (int)$item->bonus_qty_pcs }}</span>
                            @endif
                        </td>
                        <td class="text-left">{{ $item->item->title }}</td>
                        <td>{{ number_format($item->item->retail ?? 0, 0) }}</td>
                        <td>{{ number_format($item->trade_price, 0) }}</td>
                        <td>{{ \App\Support\AmountFormatter::discountPercent($item->discount, $subtotal_gross) }}</td>
                        <td>{{ \App\Support\AmountFormatter::format($after_disc_rate) }}</td>
                        <td class="text-right">{{ \App\Support\AmountFormatter::format($item->subtotal - $item->discount) }}</td>
                    </tr>
                    @endforeach
                </tbody>
            </table>
        </div>

        <!-- Footer Section -->
        <div class="footer-section clearfix">

            <div class="footer-left">
                <div style="font-weight: bold; margin-bottom: 15px; font-size: 10px;">
                    Total # Of Items : &nbsp; {{ $sale->items->count() }}
                </div>

                <div class="auth-sign-line">
                    Check By Name & Time
                </div>
            </div>

            <div class="footer-center">
                <div style="font-weight: bold; margin-top: 0px; font-size: 10px;">
                    Discount Amount : &nbsp; {{ \App\Support\AmountFormatter::format($sale->discount_total) }}
                </div>
            </div>

            <div class="footer-right">
                <div style="display: inline-block; width: 100%;">
                    <table class="footer-totals-table" align="right">
                        
                        <!-- Courier Charges -->
                        <tr>
                            <td class="label">Courier Charges :-</td>
                            <td class="value">{{ \App\Support\AmountFormatter::format($sale->courier_charges ?? 0) }}</td>
                        </tr>
                       
                        <!-- Extra Discount -->
                        @if($sale->extra_discount > 0)
                        <tr>
                            <td class="label">Extra Discount :-</td>
                            <td class="value">{{ \App\Support\AmountFormatter::format($sale->extra_discount) }}</td>
                        </tr>
                        @endif
                         <!-- Total Rs. (Net of current invoice) -->
                        <tr>
                            <td class="label">Total Rs. :-</td>
                            <td class="value">{{ \App\Support\AmountFormatter::format($sale->net_total - $sale->extra_discount) }}</td>
                        </tr>
                        <!-- Previous Balance -->
                        @php
                        $total_receivable = (float)($sale->total_receivable ?? 0);
                        $remaining_amount = (float)($sale->remaining_amount ?? 0);
                        $paid_amount = (float)($sale->paid_amount ?? 0);
                        $prev_balance = $total_receivable > 0 
                            ? max(0, round($total_receivable - ($remaining_amount + $paid_amount), 2)) 
                            : 0;
                        @endphp
                        <tr>
                            <td class="label">Previous Balance :-</td>
                            <td class="value">{{ \App\Support\AmountFormatter::format($prev_balance) }}</td>
                        </tr>
                        <!-- Divider Line -->
                        <tr>
                            <td colspan="2" style="border-bottom: 1px dashed #000;"></td>
                        </tr>

                        <!-- Total Balance -->
                        <tr>
                            <td class="label">Total Balance :-</td>
                            <td class="value">{{ \App\Support\AmountFormatter::format(($sale->net_total - $sale->extra_discount) + $prev_balance) }}</td>
                        </tr>
                        <!-- Advance Adjusted / Cash Received -->
                        @php
                        $applied_advance = round((float)($pdfPaymentSummary['applied_advance'] ?? 0), 2);
                        $cash_received = isset($pdfPaymentSummary['cash_received'])
                            ? round((float)$pdfPaymentSummary['cash_received'], 2)
                            : round((float)($sale->paid_amount ?? 0), 2);
                        @endphp
                        @if($applied_advance > 0.005)
                        <tr>
                            <td class="label">Advance Adjusted :-</td>
                            <td class="value">{{ \App\Support\AmountFormatter::format($applied_advance) }}</td>
                        </tr>
                        @if($cash_received > 0.005)
                        <tr>
                            <td class="label">Cash Received :-</td>
                            <td class="value">{{ \App\Support\AmountFormatter::format($cash_received) }}</td>
                        </tr>
                        @endif
                        @else
                        <tr>
                            <td class="label">Cash Received :-</td>
                            <td class="value">{{ \App\Support\AmountFormatter::format($sale->paid_amount) }}</td>
                        </tr>
                        @endif
                        <!-- Divider Line -->
                        <tr>
                            <td colspan="2" style="border-bottom: 1px dashed #000;"></td>
                        </tr>

                        <!-- Total Receivable -->
                        @php
                        $bill_receivable = round((($sale->net_total - $sale->extra_discount) + $prev_balance) - $sale->paid_amount, 2);
                        $remaining_advance = round((float)($pdfPaymentSummary['remaining_advance'] ?? 0), 2);
                        $display_receivable = ($bill_receivable <= 0.005 && $remaining_advance > 0.005)
                            ? -$remaining_advance
                            : $bill_receivable;
                        @endphp
                        <tr>
                            <td class="label">Total Receivable :</td>
                            <td class="value">{{ \App\Support\AmountFormatter::format($display_receivable) }}</td>
                        </tr>
                    </table>
                </div>
            </div>

        </div>

        <!-- Branded Footer -->
        <div style="margin-top: 18px; padding-top: 8px; border-top: 1px dashed #000; text-align: center; font-family: Arial, sans-serif;">
            <div style="font-size: 9px; color: #000; margin-bottom: 3px;">
                Phone: {{ $firm->phone ?? '' }} 
            </div>
            <div style="font-size: 9.5px; font-weight: bold; color: #000; margin-bottom: 2px;">
                Thank you for choosing {{ $firm->name ?? 'us' }}.
            </div>
            <div style="font-size: 8px; color: #272727ff; letter-spacing: 0.3px;">
                Developed by <strong>AISH TYCOONS</strong> <span style="font-family: DejaVu Sans, sans-serif; color: #e11d48; font-size: 9px;">&#9829;</span> Call 0345-2800819
            </div>
        </div>
    </div>
</body>

</html>