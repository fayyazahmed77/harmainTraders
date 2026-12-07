@extends('pdf.purchase.layout')

@section('content')
<thead>
    <tr>
        <th width="30">S.#</th>
        <th width="70">Inv #</th>
        <th width="90">Date</th>
        <th>Account</th>
        <th width="80">Gross</th>
        <th width="80">Disc %</th>
        <th width="100">Net Amount</th>
        <th width="80">Cash Paid</th>
    </tr>
</thead>
<tbody>
    @php 
        $fmtPct = fn($v) => (abs((float)$v) < 0.005 ? '0%' : rtrim(rtrim(number_format((float)$v, 2, '.', ''), '0'), '.') . '%');
        $totalGross = 0;
        $totalDiscBase = 0;
        $totalDiscount = 0;
        $totalPaid = 0;
    @endphp
    @foreach($data as $index => $row)
    @php 
        $totalGross += $row['gross'];
        $totalDiscBase += (float)($row['disc_base'] ?? $row['gross']);
        $totalDiscount += $row['discount'];
        $totalPaid += $row['paid_amount'];
        $discPct = $row['disc_percent'] ?? ($row['gross'] > 0 ? ($row['discount'] / $row['gross']) * 100 : 0);
    @endphp
    <tr>
        <td class="text-center">{{ $index + 1 }}</td>
        <td class="text-center font-black">{{ $row['invoice'] }}</td>
        <td class="text-center">{{ strtoupper(\Carbon\Carbon::parse($row['date'])->format('d M y')) }}</td>
        <td class="uppercase">{{ $row['account_name'] }}</td>
        <td class="text-right">{{ $row['gross'] > 0 ? \App\Support\AmountFormatter::format($row['gross']) : '' }}</td>
        <td class="text-right text-rose">{{ $row['discount'] != 0 ? $fmtPct($discPct) : '' }}</td>
        <td class="text-right font-black">{{ $row['amount'] > 0 ? \App\Support\AmountFormatter::format($row['amount']) : '' }}</td>
        <td class="text-right">{{ $row['paid_amount'] > 0 ? \App\Support\AmountFormatter::format($row['paid_amount']) : '' }}</td>
    </tr>
    @endforeach
</tbody>
<tfoot>
    <tr class="total-row">
        <td colspan="4" class="text-center">GRAND TOTALS</td>
        <td class="text-right">{{ \App\Support\AmountFormatter::format($totalGross) }}</td>
        <td class="text-right">{{ $fmtPct($totalDiscBase > 0 ? ($totalDiscount / $totalDiscBase) * 100 : 0) }}</td>
        <td class="text-right">{{ \App\Support\AmountFormatter::format($totals['amount']) }}</td>
        <td class="text-right">{{ \App\Support\AmountFormatter::format($totalPaid) }}</td>
    </tr>
</tfoot>
@endsection
