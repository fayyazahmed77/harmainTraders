@extends('pdf.sales.layout')

@section('content')
@php
    $fmtPct = fn($v) => (abs((float)$v) < 0.005 ? '0%' : rtrim(rtrim(number_format((float)$v, 2, '.', ''), '0'), '.') . '%');
    $totalDiscount = collect($data)->sum('discount');
    $totalAmount = collect($data)->sum('amount');
@endphp
<table>
    <thead>
        <tr>
            <th style="width: 30px;">S.#</th>
            <th style="width: 60px;">Inv #</th>
            <th style="width: 70px;">Date</th>
            <th>Customer</th>
            <th>Product Description</th>
            <th style="width: 50px;" class="text-right">Qty F</th>
            <th style="width: 50px;" class="text-right">Qty P</th>
            <th style="width: 65px;" class="text-right">Rate</th>
            <th style="width: 65px;" class="text-right">Disc %</th>
            <th style="width: 80px;" class="text-right">Subtotal</th>
        </tr>
    </thead>
    <tbody>
        @foreach($data as $index => $row)
        @php
            $discPct = $row['disc_percent'] ?? ($row['amount'] > 0 ? ($row['discount'] / $row['amount']) * 100 : 0);
        @endphp
        <tr>
            <td>{{ $index + 1 }}</td>
            <td>{{ $row['invoice'] }}</td>
            <td>{{ strtoupper(date('d M y', strtotime($row['date']))) }}</td>
            <td style="text-transform: uppercase; font-size: 8px;">{{ $row['customer_name'] }}</td>
            <td style="text-transform: uppercase;">{{ $row['product_name'] }}</td>
            <td class="text-right">{{ $row['qty_full'] }}</td>
            <td class="text-right">{{ $row['qty_pcs'] }}</td>
            <td class="text-right">{{ \App\Support\AmountFormatter::format($row['tp']) }}</td>
            <td class="text-right">{{ $fmtPct($discPct) }}</td>
            <td class="text-right font-bold">{{ \App\Support\AmountFormatter::format($row['amount'] - $row['discount']) }}</td>
        </tr>
        @endforeach
    </tbody>
    <tfoot>
        <tr style="background-color: #f8fafc; font-weight: 900;">
            <td colspan="5" class="text-right uppercase">Totals</td>
            <td class="text-right">{{ collect($data)->sum('qty_full') }}</td>
            <td class="text-right">{{ collect($data)->sum('qty_pcs') }}</td>
            <td></td>
            <td class="text-right">{{ $fmtPct($totalAmount > 0 ? ($totalDiscount / $totalAmount) * 100 : 0) }}</td>
            <td class="text-right">{{ \App\Support\AmountFormatter::format($totalAmount - $totalDiscount) }}</td>
        </tr>
    </tfoot>
</table>
@endsection
