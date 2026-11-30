<?php

namespace App\Http\Controllers;

use App\Services\PurchaseReportBuilder;
use App\Models\Account;
use App\Models\Firm;
use App\Models\Areas;
use App\Models\Subarea;
use App\Models\ItemCategory;
use App\Models\Saleman;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Barryvdh\DomPDF\Facade\Pdf as PDF;
use Carbon\Carbon;
use Maatwebsite\Excel\Facades\Excel;
use App\Exports\PurchaseReportExport;

use Illuminate\Routing\Controllers\HasMiddleware;
use Illuminate\Routing\Controllers\Middleware;

class PurchaseReportsController extends Controller implements HasMiddleware
{
    public static function middleware(): array
    {
        return [
            new Middleware('permission:view reports'),
        ];
    }

    protected $purchaseBuilder;

    public function __construct(PurchaseReportBuilder $purchaseBuilder)
    {
        $this->purchaseBuilder = $purchaseBuilder;
    }

    public function index()
    {
        return Inertia::render('reports/purchase/index', [
            'accounts' => Account::active()->where('purchase', 1)->select('id', 'title', 'code')->get(),
            'items' => \App\Models\Items::active()->select('id', 'title', 'code')->get(),
            'firms' => Firm::select('id', 'name')->get(),
            'areas' => Areas::select('id', 'name', 'city_id', 'province_id')->get(),
            'sub_areas' => Subarea::select('id', 'name', 'area_id')->get(),
            'provinces' => \App\Models\Province::select('id', 'name', 'country_id')->get(),
            'cities' => \App\Models\City::select('id', 'name', 'province_id')->get(),
            'categories' => ItemCategory::select('id', 'name as title')->orderBy('name')->get(),
            'salesmen' => Saleman::select('id', 'name')->get(),
            'users' => User::select('id', 'name')->get(),
            'companies' => Account::active()->where('type', 5)->select('id', 'title')->orderBy('title')->get(),
        ]);
    }

    public function getData(Request $request)
    {
        $params = $request->all();
        $params['fromDate'] = isset($params['fromDate']) ? Carbon::parse($params['fromDate']) : Carbon::now()->startOfMonth();
        $params['toDate'] = isset($params['toDate']) ? Carbon::parse($params['toDate']) : Carbon::now();

        $data = $this->purchaseBuilder->calculate($params['reportId'] ?? 'transaction', $params);

        return response()->json(['data' => $data]);
    }

    public function exportPdf(Request $request)
    {
        $params = $request->all();
        $params['fromDate'] = isset($params['fromDate']) ? Carbon::parse($params['fromDate']) : Carbon::now()->startOfMonth();
        $params['toDate'] = isset($params['toDate']) ? Carbon::parse($params['toDate']) : Carbon::now();

        $data = $this->purchaseBuilder->calculate($params['reportId'] ?? 'transaction', $params);
        $reportId = $params['reportId'] ?? 'transaction';

        $totals = [
            'amount' => collect($data)->sum('amount') ?: collect($data)->sum('total_amount'),
            'qty' => collect($data)->sum('qty') ?: collect($data)->sum('total_qty'),
        ];

        $viewPath = "pdf.purchase.types.{$reportId}";
        if (!view()->exists($viewPath)) {
            $viewPath = 'pdf.purchase.layout'; // Safety
        }

        $activeFilters = $this->resolveActiveFilters($params);

        $pdf = PDF::loadView($viewPath, [
            'data' => $data,
            'params' => $params,
            'activeFilters' => $activeFilters,
            'type' => $reportId,
            'totals' => $totals
        ]);

        $orientation = in_array($reportId, ['details', 'bill', 'payment']) ? 'landscape' : 'portrait';
        $pdf->setPaper('a4', $orientation);
        return $pdf->stream('purchase_report_' . date('Ymd_His') . '.pdf');
    }

    private function resolveActiveFilters(array $params): array
    {
        $active = [];

        $add = function (string $label, ?string $value) use (&$active) {
            if ($value !== null && trim($value) !== '') {
                $active[] = ['label' => $label, 'value' => trim($value)];
            }
        };

        if (!empty($params['itemId']) && $params['itemId'] !== 'ALL') {
            $add('Product', \App\Models\Items::where('id', $params['itemId'])->value('title'));
        }
        if (!empty($params['companyId']) && $params['companyId'] !== 'ALL') {
            $add('Company', Account::where('id', $params['companyId'])->value('title'));
        }
        if (!empty($params['accountId']) && $params['accountId'] !== 'ALL') {
            $add('Supplier', Account::where('id', $params['accountId'])->value('title'));
        }
        if (!empty($params['categoryId']) && $params['categoryId'] !== 'ALL') {
            $add('Category', ItemCategory::where('id', $params['categoryId'])->value('name'));
        }
        if (!empty($params['salesmanId']) && $params['salesmanId'] !== 'ALL') {
            $add('Salesman', Saleman::where('id', $params['salesmanId'])->value('name'));
        }
        if (!empty($params['firmId']) && $params['firmId'] !== 'ALL') {
            $add('Firm', Firm::where('id', $params['firmId'])->value('name'));
        }
        if (!empty($params['provinceId']) && $params['provinceId'] !== 'ALL') {
            $add('Province', \App\Models\Province::where('id', $params['provinceId'])->value('name'));
        }
        if (!empty($params['cityId']) && $params['cityId'] !== 'ALL') {
            $add('City', \App\Models\City::where('id', $params['cityId'])->value('name'));
        }
        if (!empty($params['areaId']) && $params['areaId'] !== 'ALL') {
            $add('Area', Areas::where('id', $params['areaId'])->value('name'));
        }
        if (!empty($params['subAreaId']) && $params['subAreaId'] !== 'ALL') {
            $add('Sub Area', Subarea::where('id', $params['subAreaId'])->value('name'));
        }
        if (!empty($params['userId']) && $params['userId'] !== 'ALL') {
            $add('Input By', User::where('id', $params['userId'])->value('name'));
        }

        return $active;
    }

    public function print(Request $request)
    {
        return $this->exportPdf($request);
    }

    public function exportExcel(Request $request)
    {
        $params = $request->all();
        $params['fromDate'] = isset($params['fromDate']) ? Carbon::parse($params['fromDate']) : Carbon::now()->startOfMonth();
        $params['toDate'] = isset($params['toDate']) ? Carbon::parse($params['toDate']) : Carbon::now();

        $data = $this->purchaseBuilder->calculate($params['reportId'] ?? 'transaction', $params);
        $reportId = $params['reportId'] ?? 'transaction';

        return Excel::download(
            new PurchaseReportExport($data, $reportId), 
            'purchase_report_' . $reportId . '_' . date('Ymd_His') . '.xlsx'
        );
    }
}
