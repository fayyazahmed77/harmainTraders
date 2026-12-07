@extends('pdf.purchase.layout')

@section('content')
@php
    $fmtPct = fn($v) => (abs((float)$v) < 0.005 ? '0%' : rtrim(rtrim(number_format((float)$v, 2, '.', ''), '0'), '.') . '%');
    $totalDisc = collect($data)->sum('discount_amount');
    $totalDiscBase = collect($data)->sum(fn($r) => (float)($r['disc_base'] ?? $r['net_amount']));
@endphp
<thead>
    <tr>
        <th width="30">S.#</th>
        <th>Item Description</th>
        <th width="40">Pack</th>
        <th width="40">Full</th>
        <th width="40">Pcs</th>
        <th width="80">Gross Amount</th>
        <th width="70">Disc %</th>
        <th width="85">Net Amount</th>
    </tr>
</thead>
<tbody>
    @foreach($data as $index => $row)
    @php
        $discPct = $row['disc_percent'] ?? ($row['net_amount'] > 0 ? ($row['discount_amount'] / $row['net_amount']) * 100 : 0);
    @endphp
    <tr>
        <td class="text-center">{{ $index + 1 }}</td>
        <td class="uppercase wrap-text">{{ $row['name'] }}</td>
        <td class="text-center font-bold">{{ $row['packing'] }}</td>
        <td class="text-center font-black" style="color: #2563eb;">{{ number_format($row['qty_full'], 0) }}</td>
        <td class="text-center font-bold" style="color: #3b82f6;">{{ number_format($row['qty_pcs'], 0) }}</td>
        <td class="text-right">{{ \App\Support\AmountFormatter::format($row['gross_amount']) }}</td>
        <td class="text-right font-bold" style="color: #e11d48;">{{ $fmtPct($discPct) }}</td>
        <td class="text-right font-black" style="color: #059669;">{{ \App\Support\AmountFormatter::format($row['net_amount']) }}</td>
    </tr>
    @endforeach
</tbody>
<tfoot>
    <tr class="total-row">
        <td colspan="3" class="text-center">GRAND TOTALS</td>
        <td class="text-center" style="color: #2563eb;">{{ number_format(collect($data)->sum('qty_full'), 0) }}</td>
        <td class="text-center" style="color: #3b82f6;">{{ number_format(collect($data)->sum('qty_pcs'), 0) }}</td>
        <td class="text-right">{{ \App\Support\AmountFormatter::format(collect($data)->sum('gross_amount')) }}</td>
        <td class="text-right" style="color: #e11d48;">{{ $fmtPct($totalDiscBase > 0 ? ($totalDisc / $totalDiscBase) * 100 : 0) }}</td>
        <td class="text-right" style="color: #059669;">{{ \App\Support\AmountFormatter::format(collect($data)->sum('net_amount')) }}</td>
    </tr>
</tfoot>
@endsection
