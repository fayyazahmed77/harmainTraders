<!DOCTYPE html>
<html>

<head>
    <meta charset="utf-8">
    <title>{{ $payment->voucher_no }} (Thermal)</title>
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
            font-size: 10px;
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
            font-size: 14px;
            font-weight: bold;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }

        .contact-info {
            font-size: 7.5px;
            color: #000000;
            font-weight: bold;
            margin-bottom: 3px;
            letter-spacing: 0.05px;
            white-space: nowrap;
        }

        .voucher-bar {
            border: 1px dashed #000;
            text-align: center;
            font-size: 10px;
            font-weight: bold;
            padding: 2px 0;
            text-transform: uppercase;
            margin-bottom: 5px;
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
            width: 88px;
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

        .divider {
            border-bottom: 1px dashed #000;
            margin: 4px 0;
        }

        .amount-section {
            margin: 6px 0;
            padding: 4px 0;
        }

        .amount-value {
            font-size: 13px;
            font-weight: bold;
        }

        .amount-words {
            font-size: 8px;
            font-style: italic;
            margin-top: 2px;
            color: #000;
        }

        .alloc-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 5px;
            margin-top: 3px;
        }

        .alloc-table th {
            border-bottom: 1px solid #000;
            padding: 3px 0.8mm;
            font-size: 9px;
            text-align: left;
            font-weight: bold;
        }

        .alloc-table td {
            padding: 3px 0.8mm;
            font-size: 9px;
            color: #000000;
            font-weight: bold;
            vertical-align: top;
            border-bottom: 1px solid #000;
        }

        .remarks-section {
            margin-top: 5px;
            font-size: 8px;
            padding: 4px;
            border: 1px dashed #000;
        }

        .remarks-title {
            font-weight: bold;
            text-transform: uppercase;
            font-size: 7.5px;
            margin-bottom: 1px;
        }

        .signatures {
            margin-top: 15px;
            margin-bottom: 10px;
        }

        .sig-row {
            display: table;
            width: 100%;
        }

        .sig-col {
            display: table-cell;
            width: 50%;
            text-align: center;
            vertical-align: bottom;
            font-size: 7.5px;
        }

        .sig-line {
            border-top: 0.5px solid #000;
            width: 80%;
            margin: 0 auto 3px auto;
        }

        .footer-note {
            font-size: 7.5px;
            color: #000;
            font-weight: bold;
            margin-top: 8px;
        }

        .clearfix::after {
            content: "";
            clear: both;
            display: table;
        }
    </style>
</head>

<body>

    @php
        $fmtNum = function($num) {
            return fmod((float)$num, 1) == 0 ? number_format((float)$num, 0) : \App\Support\AmountFormatter::format((float)$num);
        };

        $f_name = $payment->firm ? $payment->firm->name : 'Haramain Traders';
        $f_sub = $payment->firm ? $payment->firm->business : 'Wholesale & Supply Chain';
        $f_addr = $payment->firm ? trim($payment->firm->address1 . ' ' . $payment->firm->address2) : 'Karachi, Pakistan';
        $f_phone = $payment->firm ? $payment->firm->phone : '+92 300 0000000';
        $f_email = $payment->firm ? $payment->firm->email : 'info@haramaintraders.com';
        $f_website = $payment->firm ? $payment->firm->website : 'aishtycoons.agency';

        $totalAmount = isset($isCombined) && $isCombined
            ? $groupPayments->sum('net_amount')
            : $payment->net_amount;

        $totalDiscount = isset($isCombined) && $isCombined
            ? $groupPayments->sum('discount')
            : $payment->discount;

        $totalActualPaid = isset($isCombined) && $isCombined
            ? $groupPayments->sum('amount')
            : $payment->amount;

        // Balances
        $current_balance = (float) $payment->account->current_balance;
        $previous_balance = $current_balance + $totalAmount;
        $net_balance = $current_balance;
        $orientation = $payment->account->purchase == 1 ? 'CR' : 'DR';
    @endphp

    <div class="receipt-wrapper">
        <!-- Brand Header -->
        <div class="header text-center">
            <div class="brand-name">{{ $f_name }}</div>
            <div class="contact-info">{{ $f_sub }}</div>
            @if($payment->firm)
                <div style="font-size: 7px; color: #000000; margin-bottom: 2px;">{{ $f_addr }}</div>
            @endif
        </div>

        <!-- Voucher Title Bar -->
        <div class="voucher-bar">
            {{ $payment->type === 'RECEIPT' ? 'RECEIPT VOUCHER' : 'PAYMENT VOUCHER' }}
        </div>

        <!-- Voucher Meta Info -->
        <div class="info-section">
            <div class="info-row">
                <span class="info-label">Voucher #:</span>
                <span class="info-value">{{ $payment->voucher_no }}</span>
            </div>
            <div class="info-row">
                <span class="info-label">Date:</span>
                <span class="info-value">{{ \Carbon\Carbon::parse($payment->date)->format('d M Y') }}</span>
            </div>
            <div class="info-row">
                <span class="info-label">Time:</span>
                <span class="info-value">{{ \Carbon\Carbon::parse($payment->created_at)->setTimezone('Asia/Karachi')->format('h:i A') }}</span>
            </div>
            <div class="info-row">
                <span class="info-label">{{ $payment->type === 'RECEIPT' ? 'Received From:' : 'Paid To:' }}</span>
                <span class="info-value">{{ $payment->account->title }}</span>
            </div>
        </div>

        <div class="divider"></div>

        
       
        <table class="alloc-table">
            <thead>
                <tr>
                    <th style="width: 34%;">Account</th>
                    <th style="width: 18%;">Method</th>
                    <th style="width: 26%;">Chq # / Date</th>
                    <th style="width: 22%; padding-right: 1mm;" class="text-right">Amount</th>
                </tr>
            </thead>
            <tbody>
                @php
                    $displayPayments = isset($isCombined) && $isCombined
                        ? $groupPayments
                        : collect([$payment]);
                @endphp
                @foreach($displayPayments as $p)
                    @php
                        $acctTitle = $p->paymentAccount ? $p->paymentAccount->title : 'Cash';
                        $methodTitle = $p->payment_method ?: 'Cash';
                        $chqInfo = $p->cheque_no ? $p->cheque_no : '';
                        if ($p->cheque_date) {
                            $chqInfo .= ($chqInfo ? ' · ' : '') . \Carbon\Carbon::parse($p->cheque_date)->format('d/m/y');
                        }
                    @endphp
                    <tr>
                        <td>{{ $acctTitle }}</td>
                        <td>{{ $methodTitle }}</td>
                        <td>{{ $chqInfo ?: '-' }}</td>
                        <td class="text-right num" style="padding-right: 1mm;">{{ $fmtNum($p->amount) }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
<!-- Amount & Ledger Summary Band (Redesigned) -->
        <div class="amount-section" style="margin: 6px 0;  padding: 5px;">
            <div style="display: table; width: 100%; font-size: 10px; line-height: 1.45;">
                <div style="display: table-row; color: #000000; font-size: 11px; font-weight: bold;">
                    <div style="display: table-cell; text-align: left;">Total Amount:</div>
                    <div style="display: table-cell; text-align: right; font-weight: bold; letter-spacing: 0.3px; white-space: nowrap;">PKR {{ $fmtNum($totalActualPaid) }}</div>
                </div>
                <div style="display: table-row;">
                    <div style="display: table-cell; text-align: left; color: #000000;">Previous Balance:</div>
                    <div style="display: table-cell; text-align: right; font-weight: bold; letter-spacing: 0.3px; white-space: nowrap;">PKR {{ $fmtNum(abs($previous_balance)) }} {{ $previous_balance < 0 ? '' : $orientation }}</div>
                </div>
                <!-- <div style="display: table-row;">
                    <div style="display: table-cell; text-align: left; color: #000000;">Gross Settlement:</div>
                    <div style="display: table-cell; text-align: right; font-weight: bold;">PKR {{ $fmtNum($totalAmount) }}</div>
                </div> -->
                @if($totalDiscount > 0)
                    <div style="display: table-row; color: #000000;">
                        <div style="display: table-cell; text-align: left;">Discount (Adj):</div>
                        <div style="display: table-cell; text-align: right; font-weight: bold; letter-spacing: 0.3px; white-space: nowrap;">PKR {{ $fmtNum($totalDiscount) }}</div>
                    </div>
                @endif
                <div style="display: table-row; font-size: 11px;">
                    <div style="display: table-cell; text-align: left; padding-top: 2px; border-top: 1.5px solid #000000; font-weight: bold;">Net Balance:</div>
                    <div style="display: table-cell; text-align: right; padding-top: 2px; border-top: 1.5px solid #000000; font-weight: bold; letter-spacing: 0.3px; white-space: nowrap;">PKR {{ $fmtNum(abs($net_balance)) }} {{ $net_balance < 0 ? '' : $orientation }}</div>
                </div>
            </div>
            
            <div class="amount-words text-center" style="font-size: 8px; font-style: italic; margin-top: 5px; color: #000000; border-top: 1px dashed #dddddd; padding-top: 3px; font-weight: bold; line-height: 1.2;">
                @if($payment->amount_in_words)
                    "{{ $payment->amount_in_words }}"
                @elseif(class_exists(\NumberFormatter::class))
                    "{{ \NumberFormatter::create('en', \NumberFormatter::SPELLOUT)->format($totalAmount) }} rupees only"
                @else
                    "PKR {{ $fmtNum($totalAmount) }} only"
                @endif
            </div>
        </div>

        <!-- Payment Details Table Section -->
        
        <!-- Remarks & Communication -->
        @php
            $msgLine = $payment->messageLine ?? $payment->message_line ?? null;
        @endphp
        @if($payment->remarks || $msgLine)
            <div class="remarks-section">
                @if($payment->remarks)
                    <div class="remarks-title">Remarks:</div>
                    <div style="margin-bottom: 3px;">{{ $payment->remarks }}</div>
                @endif
                @if($msgLine)
                    <div class="remarks-title">Message:</div>
                    <div style="font-weight: bold; font-style: italic;">"{{ $msgLine->messageline ?? (is_string($msgLine) ? $msgLine : '') }}"</div>
                @endif
            </div>
        @endif

        <!-- Signature Section -->
        <div class="signatures">
            <div class="sig-row" style="margin-bottom: 6px;">
                <div class="sig-col">
                    <div style="height: 18px; font-weight: bold; font-size: 7.5px; text-align: center; width: 100%; margin-bottom: 3px; display: flex; align-items: flex-end; justify-content: center;">
                        {{ $payment->created_by_user->name ?? 'Fayyaz Ahmed' }}
                    </div>
                    <div class="sig-line"></div>
                    <div>Prepared By</div>
                </div>
                <div class="sig-col">
                    &nbsp;
                </div>
            </div>
            <div class="sig-row" style="margin-bottom: 6px;">
                <div class="sig-col">
                    &nbsp;
                </div>
                <div class="sig-col">
                    <div style="height: 18px; margin-bottom: 3px;">&nbsp;</div>
                    <div class="sig-line"></div>
                    <div>Approved By</div>
                </div>
            </div>
            <div class="sig-row">
                <div class="sig-col">
                    <div style="height: 18px; margin-bottom: 3px;">&nbsp;</div>
                    <div class="sig-line"></div>
                    <div>Received By</div>
                </div>
                <div class="sig-col">
                    &nbsp;
                </div>
            </div>
        </div>

        <div class="divider"></div>

        <!-- Footer Note -->
        <div class="footer-note text-center">
            <span style="letter-spacing: 0.25px;">Phone: {{ $f_phone }}</span><br>
            This is a computer-generated receipt.<br>
            Thank you for choosing {{ $f_name }}.
            <div style="font-size: 8px; color: #000000; letter-spacing: 0.3px;">
                Develop by <strong>AISHTYCOONS</strong> <span style="font-family: DejaVu Sans, serif; font-size: 10px;">&#9829;</span>
            </div>
        </div>
    </div>
</body>

</html>
