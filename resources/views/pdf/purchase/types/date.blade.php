@extends('pdf.purchase.layout')

@section('content')
<thead>
    <tr>
        <th width="50">S.#</th>
        <th>Date</th>
        <th width="200">Amount</th>
    </tr>
</thead>
<tbody>
    @foreach($data as $index => $row)
    <tr>
        <td class="text-center">{{ $index + 1 }}</td>
        <td class="text-center uppercase font-black">{{ strtoupper(\Carbon\Carbon::parse($row['date'])->format('d M y')) }}</td>
        <td class="text-right font-black">{{ \App\Support\AmountFormatter::format($row['total_amount']) }}</td>
    </tr>
    @endforeach
</tbody>
<tfoot>
    <tr class="total-row">
        <td colspan="2" class="text-center">GRAND TOTALS</td>
        <td class="text-right">{{ \App\Support\AmountFormatter::format($totals['amount']) }}</td>
    </tr>
</tfoot>
@endsection
