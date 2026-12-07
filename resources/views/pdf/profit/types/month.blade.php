@extends('pdf.profit.layout')

@section('title', 'Profit & Loss Month Wise')

@section('content')
<thead>
    <tr>
        <th style="width: 30px;">S.#</th>
        <th class="text-left">Month</th>
        <th style="width: 80px;">Sale Amount</th>
        <th style="width: 80px;">Pur Amount</th>
        <th style="width: 80px;">Gross Profit Loss</th>
        <th style="width: 40px;">%</th>
        <th style="width: 80px;">Expense</th>
        <th style="width: 80px;">Net Profit Loss</th>
        <th style="width: 40px;">%</th>
    </tr>
</thead>
<tbody>
    @php
        $calc_rev = 0;
        $calc_cogs = 0;
        $calc_prof = 0;
        $calc_exp = 0;
        $calc_net = 0;
    @endphp

    @foreach($data as $row)
        @php
            $calc_rev += $row['revenue'];
            $calc_cogs += $row['cogs'];
            $calc_prof += $row['profit'];
            $calc_exp += $row['expense'] ?? 0;
            $calc_net += $row['net_profit'] ?? 0;
        @endphp
        <tr>
            <td class="text-center">{{ $loop->iteration }}</td>
            <td class="uppercase text-left font-bold">{{ $row['month'] }}</td>
            <td class="text-right">{{ \App\Support\AmountFormatter::format($row['revenue']) }}</td>
            <td class="text-right">{{ \App\Support\AmountFormatter::format($row['cogs']) }}</td>
            <td class="text-right font-black">{{ \App\Support\AmountFormatter::format($row['profit']) }}</td>
            <td class="text-center font-bold">{{ \App\Support\AmountFormatter::format($row['margin']) }}</td>
            <td class="text-right">{{ number_format($row['expense'] ?? 0, 0) }}</td>
            <td class="text-right font-black">{{ \App\Support\AmountFormatter::format($row['net_profit'] ?? 0) }}</td>
            <td class="text-center font-bold">{{ \App\Support\AmountFormatter::format($row['net_margin'] ?? 0) }}</td>
        </tr>
    @endforeach
    
    @php
        $tot_margin = $calc_rev > 0 ? ($calc_prof / $calc_rev) * 100 : 0;
        $tot_net_margin = $calc_rev > 0 ? ($calc_net / $calc_rev) * 100 : 0;
    @endphp
    <tr class="total-row">
        <td colspan="2" class="text-right font-black" style="padding-right: 20px;">Total</td>
        <td class="text-right font-black">{{ \App\Support\AmountFormatter::format($calc_rev) }}</td>
        <td class="text-right font-black">{{ \App\Support\AmountFormatter::format($calc_cogs) }}</td>
        <td class="text-right font-black">{{ \App\Support\AmountFormatter::format($calc_prof) }}</td>
        <td class="text-center font-black">{{ \App\Support\AmountFormatter::format($tot_margin) }}</td>
        <td class="text-right font-black">{{ number_format($calc_exp, 0) }}</td>
        <td class="text-right font-black">{{ \App\Support\AmountFormatter::format($calc_net) }}</td>
        <td class="text-center font-black">{{ \App\Support\AmountFormatter::format($tot_net_margin) }}</td>
    </tr>
</tbody>
@endsection
