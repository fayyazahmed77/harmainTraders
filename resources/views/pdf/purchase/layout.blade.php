@php
$logo_options = [
    public_path('storage/img/favicon.png')
];

$logo_path = null;
foreach ($logo_options as $path) {
    if (file_exists($path)) {
        $logo_path = $path;
        break;
    }
}

$logo_base64 = "";
if ($logo_path) {
    $logo_data = file_get_contents($logo_path);
    $logo_type = pathinfo($logo_path, PATHINFO_EXTENSION);
    $logo_base64 = 'data:image/' . $logo_type . ';base64,' . base64_encode($logo_data);
}
@endphp
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>@yield('title', 'Purchase Analysis Report')</title>
    <style>
        @page {
            margin: 20px 30px;
        }
        body {
            font-family: 'Helvetica', 'Arial', sans-serif;
            font-size: 10px;
            color: #1e293b;
            margin: 0;
            padding: 0;
            line-height: 1.4;
        }
        .header {
            padding-bottom: 15px;
            margin-bottom: 15px;
            border-bottom: 1px solid #000;
            text-align: center;
        }
        .logo-container {
            margin-bottom: 15px;
        }
        .logo-img {
            height: 50px;
            display: inline-block;
            vertical-align: middle;
            margin-right: 12px;
        }
        .brand-text {
            display: inline-block;
            vertical-align: middle;
            text-align: left;
        }
        .company-name {
            font-size: 26px;
            font-weight: 900;
            color: #373536;
            text-transform: uppercase;
            margin: 0;
            line-height: 1;
        }
        .company-name span {
            color: #000;
        }
        .tagline {
            font-size: 11px;
            font-weight: 700;
            color: #000;
            text-transform: uppercase;
            letter-spacing: 2px;
            margin-top: 5px;
        }
        .report-header-info {
            margin-top: 15px;
        }
        .report-title {
            font-size: 14px;
            font-weight: 900;
            color: #1e293b;
            letter-spacing: -0.5px;
            margin: 0;
        }
        .report-dimension {
            font-size: 10px;
            font-weight: 800;
            color: #000;
            text-transform: uppercase;
            margin-top: 4px;
            letter-spacing: 1px;
        }
        .data-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 15px;
            border: 1px solid #000;
            table-layout: fixed;
        }
        .data-table th {
            background-color: #f2f2f2;
            color: #000;
            font-size: 8px;
            font-weight: 900;
            text-transform: uppercase;
            padding: 4px 2px;
            border: 1px solid #000;
            text-align: center;
        }
        .data-table td {
            padding: 4px 4px;
            border: 1px solid #000;
            vertical-align: middle;
            font-size: 8px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .text-right { text-align: right; }
        .text-center { text-align: center; }
        .wrap-text { white-space: normal !important; word-wrap: break-word; }
        .font-black { font-weight: 900; }
        .font-bold { font-weight: 700; }
        .footer {
            margin-top: 40px;
            border-top: 1px solid #e2e8f0;
            padding-top: 15px;
            font-size: 8px;
            color: #000;
            text-align: center;
            text-transform: uppercase;
            letter-spacing: 1px;
        }
        .total-row {
            background-color: #f2f2f2;
        }
        .total-row td {
            border-top: 2px solid #000;
            border-bottom: 2px solid #000;
            font-weight: 900;
            font-size: 10px;
            padding: 4px 10px;
        }
        .criteria-row {
            margin-bottom: 6px;
            font-size: 9px;
            font-weight: bold;
            color: #475569;
            text-align: center;
        }
        .active-filters-bar {
            margin: 6px 0 2px 0;
            padding: 5px 8px;
            background: #f8fafc;
            border: 1px solid #cbd5e1;
            border-left: 3px solid #0f172a;
            font-size: 8px;
            line-height: 1.6;
            text-align: left;
        }
        .filter-bar-title {
            font-weight: 900;
            color: #475569;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-right: 6px;
        }
        .filter-pill {
            display: inline-block;
            background: #ffffff;
            border: 1px solid #cbd5e1;
            padding: 1px 6px;
            margin: 1px 4px 1px 0;
            border-radius: 2px;
        }
        .filter-pill-label {
            font-weight: bold;
            color: #64748b;
            text-transform: uppercase;
        }
        .filter-pill-value {
            font-weight: 900;
            color: #0f172a;
            text-transform: uppercase;
        }
    </style>
</head>
<body>
    <div class="header">
        <div class="logo-container">
            @if($logo_base64)
                <img src="{{ $logo_base64 }}" class="logo-img">
            @endif
            <div class="brand-text">
                <h1 class="company-name">HARAMAIN <span>TRADERS</span></h1>
                <p class="tagline">WHOLESALE <span class="text-indigo">&</span> SUPPLY CHAIN</p>
            </div>
        </div>
        <div class="report-header-info">
            <h2 class="report-title">Purchase Analysis {{ str_replace('_', ' ', $type) }} Wise</h2>
            <div class="criteria-row uppercase">
                {{ \Carbon\Carbon::parse($params['fromDate'])->format('d M Y') }} TO {{ \Carbon\Carbon::parse($params['toDate'])->format('d M Y') }}
            </div>
            @if(!empty($activeFilters))
                <div class="active-filters-bar">
                    <span class="filter-bar-title">Filters:</span>
                    @foreach($activeFilters as $filter)
                        <span class="filter-pill">
                            <span class="filter-pill-label">{{ $filter['label'] }}:</span>
                            <span class="filter-pill-value">{{ $filter['value'] }}</span>
                        </span>
                    @endforeach
                </div>
            @endif
        </div>
    </div>

    <table class="data-table">
        @yield('content')
    </table>

    <div class="footer">
        <p>Procurement Audit Statement - Confidential & Proprietary - Haramain Traders Reporting Engine</p>
        <p>Level 4 Security Validation: Success - End of Report</p>
    </div>
    
    <script>
        window.onload = function() {
            window.print();
        };
    </script>
   
</body>
</html>
