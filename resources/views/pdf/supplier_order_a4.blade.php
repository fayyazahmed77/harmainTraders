@php
    $logo_path = storage_path('app/public/img/favicon.png');
    if (!file_exists($logo_path)) {
        $logo_path = public_path('storage/img/favicon.png');
    }
    $logo_base64 = '';
    if (file_exists($logo_path)) {
        $logo_data = file_get_contents($logo_path);
        $logo_type = pathinfo($logo_path, PATHINFO_EXTENSION);
        $logo_base64 = 'data:image/' . $logo_type . ';base64,' . base64_encode($logo_data);
    }
    $orderNo = 'ORD-' . str_pad($order->id, 5, '0', STR_PAD_LEFT);
    $partyLabel = (isset($order->supplier) && (int) $order->supplier->type === 5) ? 'Company' : 'Supplier';
    $partyPhone = $order->supplier->mobile ?? $order->supplier->telephone1 ?? '';
@endphp
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Supplier Order {{ $orderNo }}</title>
    <style>
        @page { margin: 12mm; }
        body {
            font-family: 'Helvetica', 'Arial', sans-serif;
            font-size: 11px;
            color: #111827;
            margin: 0;
            padding: 0;
        }
        table {
            width: 100%;
            border-collapse: collapse;
        }
        .header-table {
            border-bottom: 2px solid #111827;
            margin-bottom: 14px;
            padding-bottom: 8px;
        }
        .header-table td {
            border: none;
            vertical-align: middle;
            padding: 4px 0;
        }
        .brand-title {
            font-size: 20px;
            font-weight: bold;
            color: #111827;
        }
        .brand-accent { color: #ea580c; }
        .brand-sub {
            font-size: 10px;
            color: #4b5563;
            margin-top: 2px;
        }
        .doc-title {
            font-size: 18px;
            font-weight: bold;
            text-transform: uppercase;
            letter-spacing: 1px;
            margin: 0;
        }
        .info-table {
            margin-bottom: 14px;
            background: #f9fafb;
            border: 1px solid #d1d5db;
        }
        .info-table td {
            border: none;
            padding: 6px 10px;
            font-size: 10.5px;
        }
        .items-table th {
            background: #f3f4f6;
            border: 1px solid #111827;
            padding: 6px 5px;
            font-size: 10px;
            font-weight: bold;
            text-transform: uppercase;
        }
        .items-table td {
            border: 1px solid #d1d5db;
            padding: 5px 5px;
            font-size: 10px;
        }
        .text-left { text-align: left; }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .totals-wrap {
            margin-top: 14px;
            width: 100%;
        }
        .totals-table {
            width: 240px;
            margin-left: auto;
            border: 1px solid #111827;
        }
        .totals-table td {
            padding: 6px 8px;
            border-bottom: 1px solid #e5e7eb;
            font-size: 11px;
        }
        .totals-table tr.grand td {
            background: #111827;
            color: #ffffff;
            font-weight: bold;
            font-size: 12px;
            border-bottom: none;
        }
        .footer {
            margin-top: 24px;
            border-top: 1px dashed #9ca3af;
            padding-top: 8px;
            text-align: center;
            font-size: 9px;
            color: #4b5563;
        }
    </style>
</head>
<body>
    <table class="header-table">
        <tr>
            <td style="width: 60%;">
                <table>
                    <tr>
                        @if($logo_base64)
                        <td style="width: 46px; padding-right: 8px;">
                            <img src="{{ $logo_base64 }}" style="height: 38px; width: auto;">
                        </td>
                        @endif
                        <td>
                            <div class="brand-title">
                                {{ strtoupper($firm->name ?? 'HARAMAIN TRADERS') }}
                            </div>
                            <div class="brand-sub">
                                Wholesale <span class="brand-accent">&amp;</span> Supply Chain
                                @if(!empty($firm->phone)) | Tel: {{ $firm->phone }} @endif
                            </div>
                        </td>
                    </tr>
                </table>
            </td>
            <td class="text-right" style="width: 40%;">
                <div class="doc-title">Supplier Order</div>
                <div style="margin-top: 3px; font-size: 11px;">Ref: <strong>{{ $orderNo }}</strong></div>
            </td>
        </tr>
    </table>

    <table class="info-table">
        <tr>
            <td style="width: 60%;">
                <strong>{{ $partyLabel }}:</strong> {{ $order->supplier->title ?? 'N/A' }}
                @if($partyPhone)
                    <br><strong>Mobile:</strong> {{ $partyPhone }}
                @endif
            </td>
            <td class="text-right" style="width: 40%;">
                <strong>Order Date:</strong> {{ strtoupper(\Carbon\Carbon::parse($order->order_date)->format('d M Y')) }}<br>
                <strong>Total Items:</strong> {{ $order->items->count() }}
            </td>
        </tr>
    </table>

    <table class="items-table">
        <thead>
            <tr>
                <th class="text-center" style="width: 5%;">#</th>
                <th class="text-left" style="width: 35%;">Item Description</th>
                <th class="text-center" style="width: 7%;">Full</th>
                <th class="text-center" style="width: 7%;">Pcs</th>
                <th class="text-right" style="width: 10%;">M.R.P</th>
                <th class="text-right" style="width: 10%;">Rate</th>
                <th class="text-right" style="width: 7%;">Disc %</th>
                <th class="text-right" style="width: 9%;">Net Rate</th>
                <th class="text-right" style="width: 10%;">Subtotal</th>
            </tr>
        </thead>
        <tbody>
            @foreach($order->items as $index => $item)
            <tr>
                <td class="text-center">{{ $index + 1 }}</td>
                <td class="text-left"><strong>{{ $item->item->title ?? 'Unknown Item' }}</strong></td>
                <td class="text-center">{{ (int) $item->qty_full }}</td>
                <td class="text-center">{{ (int) $item->qty_pcs }}</td>
                <td class="text-right">{{ \App\Support\AmountFormatter::format((float) ($item->item->retail ?? 0)) }}</td>
                <td class="text-right">{{ \App\Support\AmountFormatter::format((float) $item->rate) }}</td>
                <td class="text-right">{{ \App\Support\AmountFormatter::format((float) $item->discount_percent) }}</td>
                <td class="text-right">{{ \App\Support\AmountFormatter::format((float) $item->net_rate) }}</td>
                <td class="text-right"><strong>{{ \App\Support\AmountFormatter::format((float) $item->subtotal) }}</strong></td>
            </tr>
            @endforeach
            @if($order->items->isEmpty())
            <tr>
                <td colspan="9" class="text-center">No items found in this order.</td>
            </tr>
            @endif
        </tbody>
    </table>

    <div class="totals-wrap">
        <table class="totals-table">
            <tr>
                <td class="text-left">Total Qty:</td>
                <td class="text-right">{{ $order->items->sum('qty_full') }}F / {{ $order->items->sum('qty_pcs') }}P</td>
            </tr>
            <tr>
                <td class="text-left">Total Discount:</td>
                <td class="text-right">Rs {{ \App\Support\AmountFormatter::format((float) $order->total_discount) }}</td>
            </tr>
            <tr class="grand">
                <td class="text-left">Net Order Total:</td>
                <td class="text-right">Rs {{ \App\Support\AmountFormatter::format((float) $order->total_amount) }}</td>
            </tr>
        </table>
    </div>

    <div class="footer">
        Thank you for your business with <strong>{{ $firm->name ?? 'Haramain Traders' }}</strong>.
        @if(!empty($firm->phone)) | Contact: {{ $firm->phone }} @endif
    </div>
</body>
</html>
