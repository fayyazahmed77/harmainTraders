@if(!isset($isExcel))
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Sales Analysis - Haramain Traders</title>
    <style>
        @page { margin: 15px; }
        body { font-family: 'Helvetica', sans-serif; font-size: 10px; color: #1e293b; margin: 0; padding: 0; }
        .header { padding: 10px 15px; border-bottom: 2px solid #000; margin-bottom: 10px; }
        .brand-name { font-size: 24px; font-weight: 900; color: #000; margin: 0; }
        .container { padding: 5px 15px; }
        table { width: 100%; border-collapse: collapse; margin-top: 5px; }
        th { border: 1px solid #000; color: #000; padding: 6px 4px; text-align: left; font-weight: 900; text-transform: uppercase; font-size: 7px; background: transparent; }
        td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .active-filters-bar {
            margin: 6px 15px 4px 15px;
            padding: 5px 8px;
            background: #f8fafc;
            border: 1px solid #cbd5e1;
            border-left: 3px solid #0f172a;
            font-size: 8px;
            line-height: 1.6;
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
        .footer { position: fixed; bottom: 10px; width: 100%; text-align: center; font-size: 7px; color: #64748b; font-weight: bold; }
    </style>
</head>
<body>
    <div class="header">
        <table style="border: none; margin: 0; width: 100%;">
            <tr>
                <td style="border: none; width: 50px; vertical-align: top;">
                    @if($logo_base64)
                        <img src="{{ $logo_base64 }}" width="45" height="45">
                    @endif
                </td>
                <td style="border: none; vertical-align: top;">
                    <div class="brand-name">Haramain <span style="color:#000">Traders</span></div>
                    <div class="brand-name" style="color:#000; font-size: 14px;">Wholesale & Supply Chain</div>
                </td>
                <td style="border: none; text-align: right; vertical-align: top;">
                    <div style="font-size: 8px; color: #64748b; font-weight: 900;">PERIOD</div>
                    <div style="font-size: 10px; font-weight: 900;">
                        {{ date('d M Y', strtotime($params['fromDate'])) }} — {{ date('d M Y', strtotime($params['toDate'])) }}
                    </div>
                </td>
            </tr>
        </table>    
    </div>

    <div style="text-align: center; margin: 5px 0; border-bottom: 1px solid #f1f5f9; padding-bottom: 8px;">
        <div style="font-size: 14px; font-weight: 900; color: #1e293b; text-transform: uppercase; letter-spacing: 1px;">
            {{ $title }}
        </div>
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
@else
    <!-- Excel Header -->
    <table>
        <tr>
            <td colspan="5" style="font-size: 18px; font-weight: bold; text-align: center;">HARAMAIN TRADERS</td>
        </tr>
        <tr>
            <td colspan="5" style="font-size: 14px; font-weight: bold; text-align: center;">{{ strtoupper($title) }}</td>
        </tr>
        <tr>
            <td colspan="5" style="text-align: center;">
                PERIOD: {{ date('d M Y', strtotime($params['fromDate'])) }} — {{ date('d M Y', strtotime($params['toDate'])) }}
            </td>
        </tr>
        @if(!empty($activeFilters))
        <tr>
            <td colspan="5" style="text-align: center; font-weight: bold;">
                FILTERS: {{ collect($activeFilters)->map(fn($f) => strtoupper($f['label'] . ': ' . $f['value']))->implode(' | ') }}
            </td>
        </tr>
        @endif
    </table>
@endif

    <div class="container">
        @yield('content')
    </div>

    @if(!isset($isExcel))
    <div class="footer">
        GENERATE AT: {{ date('d M Y H:i:s') }} | HARAMAIN TRADERS PLATFORM
    </div>
    
    @if(isset($is_print_mode) && $is_print_mode)
    <script>
        window.onload = function() {
            window.print();
        };
    </script>
    @endif
</body>
</html>
@endif
