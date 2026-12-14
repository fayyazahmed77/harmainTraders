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
@endphp
<!DOCTYPE html>
<html>

<head>
    <meta charset="utf-8">
    <title>Debit Note - Purchase Return</title>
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
            font-size: 18px;
            color: #444;
            text-transform: uppercase;
            font-weight: 500;
            text-align: center;
            letter-spacing: 1px;
            line-height: 1;
            font-family: sans-serif;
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
            color: #000;
            padding: 2px 2px;
            text-align: center;
            font-weight: bold;
            font-size: 9px;
            text-transform: capitalize;
            border-bottom: 1px dashed #000;
            border-right: 1px dashed #000;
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
            width: 150px;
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

    <div class="watermark-container">
        <img src="{{ $logo_base64 }}" alt="watermark">
    </div>

@php
    $firm = $firm ?? (isset($purchaseReturn->firm) ? $purchaseReturn->firm : null) ?? (isset($purchaseReturn->firm_id) ? \App\Models\Firm::find($purchaseReturn->firm_id) : null) ?? \App\Models\Firm::where('defult', 1)->first() ?? \App\Models\Firm::first();
@endphp

    <div class="top-section content-padding clearfix">
        <div style="float: left; width: 60%;">
            <div class="logo-section">
                <div class="logo-icon"><img src="{{ $logo_base64 }}" width="35" height="35"> </div>
                <div class="brand-text">
                    <div class="brand-name">{{ $firm->name ?? 'Haramain Traders' }}</div>
                    <div class="brand-tagline">{{ $firm->business ?? 'Wholesale & Supply Chain' }}</div>
                </div>
            </div>
        </div>
        <div class="header-contact" style="width: 40%;">
            @if(!empty($firm->phone))<div class="contact-item">Phone : {{ $firm->phone }}</div>@endif
            @if(!empty($firm->fax))<div class="contact-item">Complaint No : {{ $firm->fax }}</div>@endif
        </div>
    </div>

    <div class="banner-row">
        <table class="banner-table">
            <tr>
                <td style="width: 30%; vertical-align: middle;">
                    <div style="border-bottom: 2px solid #000; width: 100%;"></div>
                </td>
                <td style="text-align: center; vertical-align: middle; padding: 0 15px;">
                    <div class="invoice-text">PURCHASE RETURN</div>
                </td>
                <td style="width: 30%; vertical-align: middle;">
                    <div style="border-bottom: 2px solid #000; width: 100%;"></div>
                </td>
            </tr>
        </table>
    </div>

    <div class="content-padding">

        <div class="info-section clearfix">
            <div class="invoice-to-wrapper">
                <div class="customer-name">Supplier Name : {{ $purchaseReturn->supplier->title }}</div>
                <div class="customer-address">
                    Address : {{ $purchaseReturn->supplier->address1 ?? 'N/A' }}
                </div>
                <div class="customer-address" style="font-weight: bold; color: #222; margin-top: 2px;">
                    Reference Invoice : {{ $purchaseReturn->original_invoice }}
                </div>
            </div>
            <div class="invoice-details-wrapper">
                <table class="details-table" align="right">
                    <tr>
                        <td class="detail-label-cell">Registry No :</td>
                        <td class="detail-value-cell">{{ $purchaseReturn->invoice }}</td>
                    </tr>
                    <tr>
                        <td class="detail-label-cell">Return Date :</td>
                        <td class="detail-value-cell">{{ strtoupper(\Carbon\Carbon::parse($purchaseReturn->date)->format('d M y')) }}</td>
                    </tr>
                    <tr>
                        <td class="detail-label-cell">Officer :</td>
                        <td class="detail-value-cell">{{ $purchaseReturn->salesman->name ?? 'Standard' }}</td>
                    </tr>
                </table>
            </div>
        </div>

        <div class="items-section">
            <table class="items-table">
                <thead>
                    <tr>
                        <th style="width: 40px;">Box</th>
                        <th style="width: 40px;">Pcs</th>
                        <th class="text-left" style="width: 50%;">Description of Goods Returned</th>
                        <th>Rate</th>
                        <th>Dec %</th>
                        <th style="border-right: none;" class="text-right">Net Debit</th>
                    </tr>
                </thead>
                <tbody>
                    @foreach($purchaseReturn->items as $item)
                    <tr>
                        <td>{{ $item->qty_carton }}</td>
                        <td>{{ $item->qty_pcs }}</td>
                        <td class="text-left">{{ $item->item->title }}</td>
                        <td>{{ format_rate($item->trade_price) }}</td>
                        @php
                        $base = (float)$item->subtotal - (float)($item->gst_amount ?? 0);
                        $discBase = $base + (float)$item->discount;
                        @endphp
                        <td>{{ \App\Support\AmountFormatter::discountPercent($item->discount, $discBase) }}</td>
                        <td class="text-right" style="border-right: none;">{{ number_format($item->subtotal, 0) }}</td>
                    </tr>
                    @endforeach
                </tbody>
            </table>
        </div>

        <div class="footer-section clearfix">
            <div class="footer-left">
                <div style="font-weight: bold; margin-bottom: 25px; font-size: 10px;">
                    Items Dispatched : &nbsp; {{ $purchaseReturn->items->count() }}
                </div>
                <div class="auth-sign-line">Authorized Signature</div>
            </div>

            <div class="footer-center">
                @if($purchaseReturn->remarks)
                <div style="font-size: 9px; color: #666; font-style: italic; margin-top: 5px;">
                    Remarks: {{ $purchaseReturn->remarks }}
                </div>
                @endif
            </div>

            <div class="footer-right">
                <table class="footer-totals-table" align="right">
                    <tr>
                        <td class="label">Gross Reversal :-</td>
                        <td class="value">{{ number_format($purchaseReturn->gross_total, 0) }}</td>
                    </tr>

                    <tr>
                        <td class="label">Discount Reclaim :-</td>
                        <td class="value">- {{ number_format($purchaseReturn->discount_total, 0) }}</td>
                    </tr>
                    <tr>
                        <td colspan="2" style="border-bottom: 1px dashed #000;"></td>
                    </tr>
                    <tr style="font-size: 12px;">
                        <td class="label">NET DEBIT :-</td>
                        <td class="value">{{ number_format($purchaseReturn->net_total, 0) }}</td>
                    </tr>
                    <tr>
                        <td class="label">Extra Discount :-</td>
                        <td class="value">- {{ number_format($purchaseReturn->extra_discount, 0) }}</td>
                    </tr>
                    <tr style="font-size: 12px;">
                        <td class="label">NET RETURN AMOUNT :-</td>
                        <td class="value">{{ number_format($purchaseReturn->net_total - $purchaseReturn->extra_discount, 0) }}</td>
                    </tr>
                    <tr>
                        <td class="label">Previous Balance :-</td>
                        <td class="value">{{ number_format($purchaseReturn->previous_balance, 0) }}</td>
                    </tr>
                    <tr>
                        <td colspan="2" style="border-bottom: 1px dashed #000;"></td>
                    </tr>
                    <tr style="font-size: 12px;">
                        <td class="label">TOTAL BALANCE :-</td>
                        <td class="value">{{ \App\Support\AmountFormatter::format($purchaseReturn->previous_balance - ($purchaseReturn->net_total - $purchaseReturn->extra_discount)) }}</td>
                    </tr>
                    <tr>
                        <td class="label">Cash Received :-</td>
                        <td class="value">{{ number_format($purchaseReturn->paid_amount, 0) }}</td>
                    </tr>
                    <tr>
                        <td colspan="2" style="border-bottom: 1px dashed #000;"></td>
                    </tr>
                    <tr style="font-size: 12px; font-weight: bold;">
                        <td class="label">NET OUTSTANDING :</td>
                        <td class="value">{{ \App\Support\AmountFormatter::format($purchaseReturn->previous_balance - ($purchaseReturn->net_total - $purchaseReturn->extra_discount) + $purchaseReturn->paid_amount) }}</td>
                    </tr>
                </table>
            </div>
        </div>

        <!-- Branded Footer -->
        <div style="margin-top: 18px; padding-top: 8px; border-top: 1px dashed #000; text-align: center; font-family: Arial, sans-serif;">
            <div style="font-size: 9px; color: #000; margin-bottom: 3px;">
                Phone: {{ $firm->phone ?? '' }} &nbsp;&middot;&nbsp; Email: {{ $firm->email ?? '' }}
            </div>
            <div style="font-size: 9.5px; font-weight: bold; color: #000; margin-bottom: 2px;">
                Thank you for choosing {{ $firm->name ?? 'us' }}.
            </div>
            <div style="font-size: 8px; color: #555; letter-spacing: 0.3px;">
                Developed by <strong>Aish Tycoons</strong> <span style="font-family: DejaVu Sans, sans-serif; color: #e11d48; font-size: 9px;">&#9829;</span> Call 0345-2800819
            </div>
        </div>
    </div>
</body>

</html>