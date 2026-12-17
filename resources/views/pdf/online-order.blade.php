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

$firm = $firm ?? \App\Models\Firm::where('defult', 1)->first() ?? \App\Models\Firm::first();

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

$customerAccount = $order->customerUser?->account;
$customerName = $customerAccount?->title
    ?: trim(($order->customerUser?->name ?? 'Customer') . ($order->customerUser?->business_name ? ' (' . $order->customerUser->business_name . ')' : ''));
$customerAddress = $customerAccount?->address1 ?: ($order->customerUser?->address ?: 'Address not available');
$agingDays = (int) ($customerAccount?->aging_days ?? 0);
$orderDate = \Carbon\Carbon::parse($order->submitted_at ?? $order->created_at);
$invoiceDisplayNo = $order->sale?->invoice ?: $order->order_no;

$itemDiscountTotal = 0.0;
$computedLines = [];
foreach ($order->items as $it) {
    $product = $it->item;
    $packing = (float) ($it->packing_qty_snapshot ?: ($product?->packing_size ?: ($product?->packing_qty ?: 1)));
    if ($packing <= 0) {
        $packing = 1;
    }

    $totalPcs = (float) ($it->total_pcs ?? $it->quantity ?? 0);
    $boxQty = $it->qty_carton !== null ? (int) $it->qty_carton : (int) floor($totalPcs / $packing);
    $pcsQty = $it->qty_pcs !== null ? (int) $it->qty_pcs : (int) fmod($totalPcs, $packing);
    $bonusBox = (int) ($it->bonus_qty_carton ?? 0);
    $bonusPcs = (int) ($it->bonus_qty_pcs ?? 0);

    $retailPrice = (float) ($product?->retail ?? $it->retail_price ?? 0);
    $rate = (float) ($it->price_piece ?? $it->unit_price ?? $product?->trade_price ?? 0);
    $billablePcs = ($boxQty * $packing) + $pcsQty;
    if ($billablePcs <= 0 && $totalPcs > 0) {
        $billablePcs = $totalPcs;
    }

    $subtotalGross = $billablePcs * $rate;
    $lineNet = (float) ($it->line_subtotal ?? $it->subtotal ?? $subtotalGross);
    $lineDiscount = max(0.0, round($subtotalGross - $lineNet, 2));
    $itemDiscountTotal += $lineDiscount;

    $discPercent = $subtotalGross > 0 ? ($lineDiscount / $subtotalGross) * 100 : 0.0;
    $afterDiscRate = $rate * (1 - ($discPercent / 100));

    $computedLines[] = [
        'title'          => $it->item_name_snapshot ?: ($it->item_name ?: ($product?->title ?? 'Item')),
        'box'            => $boxQty,
        'pcs'            => $pcsQty,
        'bonus_box'      => $bonusBox,
        'bonus_pcs'      => $bonusPcs,
        'retail'         => $retailPrice,
        'rate'           => $rate,
        'subtotal_gross' => $subtotalGross,
        'line_discount'  => $lineDiscount,
        'after_disc'     => $afterDiscRate,
        'line_net'       => $lineNet,
    ];
}

$courierCharges = (float) ($order->delivery_charges ?? 0);
$extraDiscount = (float) ($order->discount_amount ?? 0);
$grossSubtotal = (float) ($order->current_subtotal ?: $order->original_subtotal ?: collect($computedLines)->sum('line_net'));
$currentBillTotal = (float) ($order->final_total ?: max(0, $grossSubtotal + $courierCharges - $extraDiscount));
$prevBalance = isset($previousBalance) ? (float) $previousBalance : (float) ($customerAccount?->current_balance ?? 0);
$totalBalance = $currentBillTotal + $prevBalance;
$cashReceived = (float) ($order->sale?->paid_amount ?? 0);
$totalReceivable = round($totalBalance - $cashReceived, 2);
@endphp
<!DOCTYPE html>
<html>

<head>
    <meta charset="utf-8">
    <title>Order Invoice - {{ $invoiceDisplayNo }}</title>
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

        .content-padding {
            padding: 0 5px;
        }

        .top-section {
            padding-top: 2px;
            padding-bottom: 1px;
        }

        .logo-icon {
            display: inline-block;
            vertical-align: middle;
            width: 30px;
            height: 30px;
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
            margin-bottom: 1px;
        }

        .banner-row {
            width: 100%;
            margin-bottom: 3px;
            margin-top: 2px;
            overflow: hidden;
        }

        .banner-table {
            width: 100%;
            border-collapse: collapse;
        }

        .invoice-text {
            font-size: 16px;
            color: #000;
            text-transform: uppercase;
            font-weight: bold;
            font-style: normal;
            text-align: center;
            letter-spacing: normal;
            line-height: 1.3;
            font-family: 'Helvetica', 'Arial', sans-serif !important;
        }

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
            color: #000;
            padding: 2px 2px;
            text-align: center;
            font-weight: bold;
            font-size: 9px;
            text-transform: capitalize;
            border-bottom: 1px dashed #000;
            border-right: 1px dashed #000;
        }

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

        .clearfix::after {
            content: "";
            clear: both;
            display: table;
        }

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
    @if($firm)
    @if($firm->name == 'Haramain Traders' && $logo_base64)
    <div class="watermark-container">
        <img src="{{ $logo_base64 }}" alt="watermark">
    </div>
    @endif

    <div class="top-section content-padding clearfix">
        <div style="float: left; width: 60%;">
            @if($firm->name == 'Haramain Traders')
            <div class="logo-section">
                @if($logo_base64)
                <div class="logo-icon"><img src="{{ $logo_base64 }}" width="35" height="35"></div>
                @endif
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

    <!-- Banner Row (Centered Title — Exact Match to Sale A4 PDF) -->
    <div class="banner-row">
        <table class="banner-table">
            <tr>
                <td style="width: 35%; vertical-align: middle;">
                    <div style="border-bottom: 1px dashed #000; width: 100%;"></div>
                </td>
                <td style="text-align: center; vertical-align: middle; padding: 0 15px;">
                    <div class="invoice-text">ESTIMATE</div>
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
                <div class="customer-name">Name : {{ $customerName }}</div>
                <div class="customer-address">
                    Address : {{ $customerAddress }}
                </div>
                <div class="customer-address" style="font-weight: bold; color: #222; margin-top: 2px;">
                    Invoice No : {{ $invoiceDisplayNo }}
                </div>
            </div>
            <div class="invoice-details-wrapper">
                <table class="details-table" align="right">
                    <tr>
                        <td class="detail-label-cell">Invoice Time :</td>
                        <td class="detail-value-cell">{{ $orderDate->copy()->setTimezone('Asia/Karachi')->format('h:i A') }}</td>
                    </tr>
                    <tr>
                        <td class="detail-label-cell">Invoice Date :</td>
                        <td class="detail-value-cell">{{ strtoupper($orderDate->format('d M y')) }}</td>
                    </tr>
                    <tr>
                        <td class="detail-label-cell">Due Date :</td>
                        <td class="detail-value-cell">{{ strtoupper($orderDate->copy()->addDays($agingDays)->format('d M y')) }}</td>
                    </tr>
                </table>
            </div>
        </div>

        <!-- Items Section (Exact 8-Column Dashed Table from Sale A4 PDF) -->
        <div class="items-section">
            <table class="items-table">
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
                    @foreach($computedLines as $line)
                    <tr>
                        <td>
                            {{ $line['box'] }}
                            @if($line['bonus_box'] > 0)
                                <span style="color: #666; font-size: 8px;">+ {{ $line['bonus_box'] }}</span>
                            @endif
                        </td>
                        <td>
                            {{ $line['pcs'] }}
                            @if($line['bonus_pcs'] > 0)
                                <span style="color: #666; font-size: 8px;">+ {{ $line['bonus_pcs'] }}</span>
                            @endif
                        </td>
                        <td class="text-left">{{ $line['title'] }}</td>
                        <td>{{ number_format($line['retail'], 0) }}</td>
                        <td>{{ \App\Support\AmountFormatter::format($line['rate']) }}</td>
                        <td>{{ \App\Support\AmountFormatter::discountPercent($line['line_discount'], $line['subtotal_gross']) }}</td>
                        <td>{{ \App\Support\AmountFormatter::format($line['after_disc']) }}</td>
                        <td class="text-right">{{ \App\Support\AmountFormatter::format($line['line_net']) }}</td>
                    </tr>
                    @endforeach
                </tbody>
            </table>
        </div>

        <!-- Footer Section (Exact 3-Column Layout from Sale A4 PDF) -->
        <div class="footer-section clearfix">

            <div class="footer-left">
                <div style="font-weight: bold; margin-bottom: 15px; font-size: 10px;">
                    Total # Of Items : &nbsp; {{ count($computedLines) }}
                </div>

                <div class="auth-sign-line">
                    Check By Name & Time
                </div>
            </div>

            <div class="footer-center">
                <div style="font-weight: bold; margin-top: 0px; font-size: 10px;">
                    Discount Amount : &nbsp; {{ \App\Support\AmountFormatter::format($itemDiscountTotal) }}
                </div>
            </div>

            <div class="footer-right">
                <div style="display: inline-block; width: 100%;">
                    <table class="footer-totals-table" align="right">
                        <tr>
                            <td class="label">Courier Charges :-</td>
                            <td class="value">{{ \App\Support\AmountFormatter::format($courierCharges) }}</td>
                        </tr>

                        @if($extraDiscount > 0)
                        <tr>
                            <td class="label">Extra Discount :-</td>
                            <td class="value">{{ \App\Support\AmountFormatter::format($extraDiscount) }}</td>
                        </tr>
                        @endif

                        <tr>
                            <td class="label">Total Rs. :-</td>
                            <td class="value">{{ \App\Support\AmountFormatter::format($currentBillTotal) }}</td>
                        </tr>

                        <tr>
                            <td class="label">Previous Balance :-</td>
                            <td class="value">{{ \App\Support\AmountFormatter::format($prevBalance) }}</td>
                        </tr>

                        <tr>
                            <td colspan="2" style="border-bottom: 1px dashed #000;"></td>
                        </tr>

                        <tr>
                            <td class="label">Total Balance :-</td>
                            <td class="value">{{ \App\Support\AmountFormatter::format($totalBalance) }}</td>
                        </tr>

                        <tr>
                            <td class="label">Cash Received :-</td>
                            <td class="value">{{ \App\Support\AmountFormatter::format($cashReceived) }}</td>
                        </tr>

                        <tr>
                            <td colspan="2" style="border-bottom: 1px dashed #000;"></td>
                        </tr>

                        <tr>
                            <td class="label">Total Receivable :</td>
                            <td class="value">{{ \App\Support\AmountFormatter::format($totalReceivable) }}</td>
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
