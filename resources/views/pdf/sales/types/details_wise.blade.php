@extends('pdf.sales.layout')

@section('content')
@php
    $fmtPct = fn($v) => (abs((float)$v) < 0.005 ? '0%' : rtrim(rtrim(number_format((float)$v, 2, '.', ''), '0'), '.') . '%');
    $totalGross = collect($data)->sum('gross');
    $totalDiscount = collect($data)->sum('discount');
@endphp
<table>
    <thead>
        <tr>
            <th style="width: 30px;">S.#</th>
            <th style="width: 100px;">Date</th>
            <th style="width: 70px;" class="text-right">Bill Count</th>
            <th style="width: 70px;" class="text-right">Qty F</th>
            <th style="width: 70px;" class="text-right">Qty P</th>
            <th style="width: 90px;" class="text-right">Gross</th>
            <th style="width: 90px;" class="text-right">Disc %</th>
            <th style="width: 90px;" class="text-right">Sales Return</th>
            <th style="width: 100px;" class="text-right">Net Amount</th>
        </tr>
    </thead>
    <tbody>
        @foreach($data as $index => $row)
        @php
            $discPct = $row['disc_percent'] ?? ($row['gross'] > 0 ? ($row['discount'] / $row['gross']) * 100 : 0);
        @endphp
        <tr>
            <td>{{ $index + 1 }}</td>
            <td>{{ strtoupper(date('d M Y', strtotime($row['date']))) }}</td>
            <td class="text-right">{{ number_format($row['bill_count'], 0) }}</td>
            <td class="text-right">{{ number_format($row['qty_full'], 0) }}</td>
            <td class="text-right">{{ number_format($row['qty_pcs'], 0) }}</td>
            <td class="text-right">{{ \App\Support\AmountFormatter::format($row['gross']) }}</td>
            <td class="text-right">{{ $row['discount'] > 0 ? $fmtPct($discPct) : '0%' }}</td>
            <td class="text-right">{{ \App\Support\AmountFormatter::format($row['sales_return'] ?? 0) }}</td>
            <td class="text-right font-bold">{{ \App\Support\AmountFormatter::format($row['amount']) }}</td>
        </tr>
        @endforeach
    </tbody>
    <tfoot>
        <tr style="background-color: #f8fafc; font-weight: 900;">
            <td colspan="2" class="text-right uppercase">Totals</td>
            <td class="text-right">{{ collect($data)->sum('bill_count') }}</td>
            <td class="text-right">{{ collect($data)->sum('qty_full') }}</td>
            <td class="text-right">{{ collect($data)->sum('qty_pcs') }}</td>
            <td class="text-right">{{ \App\Support\AmountFormatter::format($totalGross) }}</td>
            <td class="text-right">{{ $fmtPct($totalGross > 0 ? ($totalDiscount / $totalGross) * 100 : 0) }}</td>
            <td class="text-right">{{ \App\Support\AmountFormatter::format(collect($data)->sum('sales_return')) }}</td>
            <td class="text-right">{{ \App\Support\AmountFormatter::format(collect($data)->sum('amount')) }}</td>
        </tr>
    </tfoot>
</table>
@endsection
