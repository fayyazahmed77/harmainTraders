@extends('pdf.purchase.layout')

@section('content')
@php
    $fmtPct = fn($v) => (abs((float)$v) < 0.005 ? '0%' : rtrim(rtrim(number_format((float)$v, 2, '.', ''), '0'), '.') . '%');
    $groupedData = collect($data)->groupBy('month_key');
@endphp

@foreach($groupedData as $monthKey => $accounts)
    @php
        $first = $accounts->first();
        $monthTotal = $accounts->sum('total_amount');
        $monthGross = $accounts->sum('gross_amount');
        $monthDisc = $accounts->sum('discount_amount');
    @endphp
    <thead>
        <tr class="total-row" style="background-color: #f8fafc;">
            <th colspan="8" class="text-center" style="font-size: 11px; color: #059669; padding: 6px; letter-spacing: 2px;">
                {{ strtoupper($first['month_name']) }} PROCUREMENT SUMMARY
            </th>
        </tr>
        <tr>
            <th width="30">S.#</th>
            <th>Account (Party)</th>
            <th width="75">Amount</th>
            <th width="65">Disc %</th>
            <th width="55">TXT</th>
            <th width="75">Total</th>
            <th width="75">Paid</th>
            <th width="75">Balance</th>
        </tr>
    </thead>
    <tbody>
        @foreach($accounts as $idx => $row)
        @php
            $discPct = $row['disc_percent'] ?? ($row['gross_amount'] > 0 ? ($row['discount_amount'] / $row['gross_amount']) * 100 : 0);
        @endphp
        <tr>
            <td class="text-center">{{ $idx + 1 }}</td>
            <td class="uppercase wrap-text">{{ $row['account_name'] }}</td>
            <td class="text-right">{{ \App\Support\AmountFormatter::format($row['gross_amount']) }}</td>
            <td class="text-right" style="color: #e11d48;">{{ $fmtPct($discPct) }}</td>
            <td class="text-right" style="color: #d97706;">{{ \App\Support\AmountFormatter::format($row['tax_amount']) }}</td>
            <td class="text-right font-black">{{ \App\Support\AmountFormatter::format($row['total_amount']) }}</td>
            <td class="text-right font-bold" style="color: #059669;">{{ \App\Support\AmountFormatter::format($row['paid_amount']) }}</td>
            <td class="text-right font-black" style="color: #dc2626;">{{ \App\Support\AmountFormatter::format($row['balance']) }}</td>
        </tr>
        @endforeach
    </tbody>
    <tfoot>
        <tr class="total-row" style="background-color: #ecfdf5;">
            <td colspan="2" class="text-center" style="font-size: 9px;">{{ strtoupper($first['month_name']) }} TOTALS</td>
            <td class="text-right" style="font-size: 9px;">{{ \App\Support\AmountFormatter::format($monthGross) }}</td>
            <td class="text-right" style="font-size: 9px;">{{ $fmtPct($monthGross > 0 ? ($monthDisc / $monthGross) * 100 : 0) }}</td>
            <td class="text-right" style="font-size: 9px;">{{ \App\Support\AmountFormatter::format($accounts->sum('tax_amount')) }}</td>
            <td class="text-right font-black" style="font-size: 9px;">{{ \App\Support\AmountFormatter::format($monthTotal) }}</td>
            <td class="text-right" style="font-size: 9px; color: #059669;">{{ \App\Support\AmountFormatter::format($accounts->sum('paid_amount')) }}</td>
            <td class="text-right" style="font-size: 9px; color: #dc2626;">{{ \App\Support\AmountFormatter::format($accounts->sum('balance')) }}</td>
        </tr>
    </tfoot>
    {{-- Spacer --}}
    <tr style="border:none; height: 18px;"><td colspan="8" style="border:none; background:transparent;"></td></tr>
@endforeach

@endsection
