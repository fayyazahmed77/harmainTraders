@extends('pdf.sales.layout')

@section('content')
<table style="border: 1px solid #000; width: 100%;">
    <thead>
        <tr style="background-color: #f0f0f0;">
            <th style="width: 30px; border: 1px solid #000; padding: 4px; text-align: center;">S.#</th>
            <th style="border: 1px solid #000; padding: 4px; text-align: center;">Salesman</th>
            <th style="width: 70px; border: 1px solid #000; padding: 4px; text-align: center;">Gross</th>
            <th style="width: 70px; border: 1px solid #000; padding: 4px; text-align: center;">Disc %</th>
            <th style="width: 80px; border: 1px solid #000; padding: 4px; text-align: center;">Net Amount</th>
            <th style="width: 80px; border: 1px solid #000; padding: 4px; text-align: center;">Recovery</th>
            <th style="width: 50px; border: 1px solid #000; padding: 4px; text-align: center;">Per %</th>
        </tr>
    </thead>
    <tbody>
        @php
            $fmtPct = fn($v) => (abs((float)$v) < 0.005 ? '0%' : rtrim(rtrim(number_format((float)$v, 2, '.', ''), '0'), '.') . '%');
            $totals = [
                'gross' => 0,
                'disc_base' => 0,
                'discount' => 0,
                'amount' => 0,
                'recovery' => 0
            ];
        @endphp
        
        @foreach($data as $idx => $row)
            @php
                $totals['gross'] += $row['gross'];
                $totals['disc_base'] += (float)($row['disc_base'] ?? $row['gross']);
                $totals['discount'] += $row['discount'];
                $totals['amount'] += $row['amount'];
                $totals['recovery'] += $row['recovery'];
                $discPct = $row['disc_percent'] ?? ($row['gross'] > 0 ? ($row['discount'] / $row['gross']) * 100 : 0);
            @endphp
            <tr>
                <td style="text-align: center; border: 0.5px solid #000; padding: 3px; font-size: 8px;">{{ $idx + 1 }}</td>
                <td style="border: 0.5px solid #000; padding: 3px; font-size: 9px; font-weight: bold; text-transform: uppercase;">{{ $row['salesman_name'] }}</td>
                <td style="text-align: right; border: 0.5px solid #000; padding: 3px; font-size: 8px;">{{ \App\Support\AmountFormatter::format($row['gross']) }}</td>
                <td style="text-align: right; border: 0.5px solid #000; padding: 3px; font-size: 8px; color: #666;">{{ $fmtPct($discPct) }}</td>
                <td style="text-align: right; border: 0.5px solid #000; padding: 3px; font-size: 9px; font-weight: bold;">{{ \App\Support\AmountFormatter::format($row['amount']) }}</td>
                <td style="text-align: right; border: 0.5px solid #000; padding: 3px; font-size: 9px;">{{ \App\Support\AmountFormatter::format($row['recovery']) }}</td>
                <td style="text-align: right; border: 0.5px solid #000; padding: 3px; font-size: 8px;">{{ \App\Support\AmountFormatter::format($row['percentage']) }}%</td>
            </tr>
        @endforeach
    </tbody>
    <tfoot>
        <tr style="border-top: 2px solid #000; font-weight: bold; background-color: #f8f8f8;">
            <td colspan="2" style="text-align: right; border: 1px solid #000; padding: 5px; text-transform: uppercase; font-size: 10px;">Total</td>
            <td style="text-align: right; border: 1px solid #000; padding: 5px; font-size: 9px;">{{ \App\Support\AmountFormatter::format($totals['gross']) }}</td>
            <td style="text-align: right; border: 1px solid #000; padding: 5px; font-size: 9px;">{{ $fmtPct($totals['disc_base'] > 0 ? ($totals['discount'] / $totals['disc_base']) * 100 : 0) }}</td>
            <td style="text-align: right; border: 1px solid #000; padding: 5px; font-size: 10px;">{{ \App\Support\AmountFormatter::format($totals['amount']) }}</td>
            <td style="text-align: right; border: 1px solid #000; padding: 5px; font-size: 10px;">{{ \App\Support\AmountFormatter::format($totals['recovery']) }}</td>
            <td style="text-align: right; border: 1px solid #000; padding: 5px; font-size: 9px;">100.00%</td>
        </tr>
    </tfoot>
</table>
@endsection
