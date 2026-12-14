@php
$logo_path = storage_path('app/public/img/favicon.png');
if (!file_exists($logo_path)) {
$logo_path = public_path('storage/img/favicon.png');
}

$logo_base64 = "";
if (file_exists($logo_path)) {
$logo_data = file_get_contents($logo_path);
$logo_type = pathinfo($logo_path, PATHINFO_EXTENSION);
$logo_base64 = 'data:image/' . $logo_type . ';base64,' . base64_encode($logo_data);
}
@endphp
<!DOCTYPE html>
<html>

<head>
    <meta charset="utf-8">
    <title>Offer List - {{ $offer->account->title ?? "General Client" }}</title>
    <style>
        body {
            font-family: sans-serif;
            font-size: 12px;
        }

        .header {
            width: 100%;
            margin-bottom: 20px;
        }

        .header-left {
            float: left;
        }

        .header-right {
            float: right;
            text-align: right;
        }

        .clear {
            clear: both;
        }

        .logo-section {
            margin-bottom: 10px;
        }

        .logo-icon {
            display: inline-block;
            vertical-align: middle;
            width: 40px;
            height: 40px;
            margin-right: 10px;
        }

        .brand-text {
            display: inline-block;
            vertical-align: middle;
        }

        .brand-name {
            font-size: 18px;
            font-weight: bold;
            color: #444;
            line-height: 1.2;
        }

        .brand-tagline {
            font-size: 9px;
            color: #888;
            letter-spacing: 1px;
            text-transform: uppercase;
        }

        .category-title {
            font-weight: bold;
            font-size: 14px;
            margin-top: 15px;
            margin-bottom: 5px;
            text-transform: uppercase;
            color: #f97316;
        }

        table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 10px;
        }

        th,
        td {
            border: 1px solid #000;
            padding: 5px;
            text-align: center;
        }

        th {
            background-color: #f0f0f0;
            font-weight: bold;
        }

        .text-left {
            text-align: left;
        }
    </style>
</head>

<body>
@php
    $showDefaultHeader = true;
    if (isset($offer->firm) && $offer->firm) {
        $showDefaultHeader = false;
        $firm = $offer->firm;
        $firm_logo_base64 = "";
        if ($firm->logo) {
            $firm_logo_path = public_path('storage/' . $firm->logo);
            if (file_exists($firm_logo_path)) {
                $firm_logo_data = file_get_contents($firm_logo_path);
                $firm_logo_type = pathinfo($firm_logo_path, PATHINFO_EXTENSION);
                $firm_logo_base64 = 'data:image/' . $firm_logo_type . ';base64,' . base64_encode($firm_logo_data);
            }
        }
    }
@endphp

@if($showDefaultHeader)
    <div class="logo-section" style="text-align: center; margin-bottom: 15px;">
        <div class="logo-icon" style="display: inline-block;">
            <img src="{{ $logo_base64 }}" width="40" height="40" alt="Logo">
        </div>
        <div class="brand-text" style="display: inline-block;">
            <div class="brand-name">Haramain <span style="color:#000">Traders</span></div>
            <div class="brand-tagline">Wholesale <span style="color:#000">&</span> Supply Chain</div>
        </div>
    </div>
    <div style="text-align: center; margin-bottom: 15px;">
        <span>1st floor, shop#163, Alavi Chamber, Near HBL, Opposite Zeenat Medicine Market, Nappier Road, Karachi</span><br>
        <span>Sales team: 0332 3218684 &nbsp;|&nbsp; Complain: 0343 8772357</span>
    </div>
@else
    <div class="logo-section" style="text-align: center; margin-bottom: 15px;">
        @if($firm_logo_base64)
            <div class="logo-icon" style="display: inline-block;">
                <img src="{{ $firm_logo_base64 }}" width="40" height="40" alt="Logo">
            </div>
        @endif
        <div class="brand-text" style="display: inline-block;">
            <div class="brand-name">{{ $firm->name }}</div>
            <div class="brand-tagline">{{ $firm->business }}</div>
        </div>
    </div>
    <div style="text-align: center; margin-bottom: 15px;">
        <span>{{ $firm->address1 }} {{ $firm->address2 }} {{ $firm->address3 }}</span><br>
        <span>Phone No. : {{ $firm->phone }}</span>
    </div>
@endif
    <div class="header">
        <div class="header-left">
            <strong>Name:</strong> {{ $offer->account->title ?? "General Offer" }}<br>
            <small>{{ $offer->account->address ?? "Karachi, Pakistan" }}</small>
        </div>
        <div class="header-right">
            <strong>Date:</strong> {{ \Carbon\Carbon::parse($offer->date)->format('d M Y') }}
        </div>
        <div class="clear"></div>
    </div>

    @php
    $groupedItems = $offer->items->groupBy(function($item) use ($groupBy) {
        if ($groupBy === 'company') {
            $companyTitle = $item->items->companyAccount->title ?? null;
            return !empty(trim((string)$companyTitle)) ? trim($companyTitle) : 'NO COMPANY';
        }

        if (isset($item->items) && isset($item->items->category)) {
            if ($item->items->relationLoaded('category') && $item->items->category instanceof \App\Models\ItemCategory) {
                return trim($item->items->category->name);
            }

            if (is_numeric($item->items->category)) {
                $cat = \App\Models\ItemCategory::find($item->items->category);
                return $cat ? trim($cat->name) : 'UNCATEGORIZED';
            }
        }
        return 'UNCATEGORIZED';
    })->sortKeys(SORT_NATURAL | SORT_FLAG_CASE)->map(function($items) {
        return $items->sortBy(function($item) {
            return strtolower(trim($item->items->title ?? ''));
        }, SORT_NATURAL | SORT_FLAG_CASE);
    });
    @endphp

    @foreach($groupedItems as $groupName => $items)
    <div class="category-title">{{ $groupName }}</div>
    <table>
        <thead>
                <th class="text-left" style="width: 45%;">Items</th>
                @if($offer->offertype == '1')
                    <th>Pack Ctn</th>
                    <th>Loose Ctn</th>
                @else
                    <th>Rate</th>
                @endif
                <th>M.R.P</th>
                <th>Scheme</th>
        </thead>
        <tbody>
            @foreach($items as $item)
            <tr>
                <td class="text-left">
                    {{ $item->items->title }}
                    @if($groupBy === 'category')
                        <br><small style="color: #666;">{{ $item->items->companyAccount->title ?? '' }}</small>
                    @endif
                </td>
                @if($offer->offertype == '1')
                    <td>{{ \App\Support\AmountFormatter::format($item->pack_ctn) }}</td>
                    <td>{{ \App\Support\AmountFormatter::format($item->loos_ctn) }}</td>
                @else
                    <td>{{ \App\Support\AmountFormatter::format($item->price) }}</td>
                @endif
                <td>{{ \App\Support\AmountFormatter::format($item->mrp) }}</td>
                <td>{{ $item->scheme }}</td>
            </tr>
            @endforeach
        </tbody>
    </table>
    @endforeach

    @if($offer->messageLine)
    <div style="margin-top: 20px; padding: 10px; border: 1px solid #e2e8f0; background-color: #f8fafc; border-radius: 5px;">
        <div style="font-size: 10px; font-weight: bold; color: #0284c7; text-transform: uppercase; margin-bottom: 5px;">Message Line / Instruction:</div>
        <div style="font-size: 12px; font-weight: bold; color: #0f172a; border-left: 3px solid #38bdf8; padding-left: 10px; font-style: italic;">
            "{{ $offer->messageLine->messageline }}"
        </div>
    </div>
    @endif
</body>

</html>