<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class PurchaseReportBuilder
{
    private function getPurchaseItemsQuery($fromDate, $toDate)
    {
        return DB::table('purchase_items')
            ->join('purchases', 'purchase_items.purchase_id', '=', 'purchases.id')
            ->whereBetween('purchases.date', [$fromDate, $toDate]);
    }

    private function getPurchaseQuery($fromDate, $toDate)
    {
        return DB::table('purchases')
            ->whereBetween('purchases.date', [$fromDate, $toDate]);
    }

    private function transformToArray($collection)
    {
        return $collection->map(function($row) {
            return (array)$row;
        })->toArray();
    }

    private function calcDiscPercent($discount, $grossBase): float
    {
        $disc = (float) $discount;
        $base = (float) $grossBase;
        if ($base <= 0 || abs($disc) < 0.0001) {
            return 0.0;
        }
        return round(($disc / $base) * 100, 2);
    }

    private function attachDiscPercent(array $rows, string $discKey, string $baseKey): array
    {
        return array_map(function ($row) use ($discKey, $baseKey) {
            $base = (float) ($row[$baseKey] ?? 0);
            $row['disc_base'] = $base;
            $row['disc_percent'] = $this->calcDiscPercent($row[$discKey] ?? 0, $base);
            return $row;
        }, $rows);
    }

    public function billWise($fromDate, $toDate, $filters = [])
    {
        $query = $this->getPurchaseQuery($fromDate, $toDate)
            ->join('accounts', 'purchases.supplier_id', '=', 'accounts.id');

        if (!empty($filters['account_id'])) $query->where('purchases.supplier_id', $filters['account_id']);
        if (!empty($filters['firm_id'])) $query->where('purchases.firm_id', $filters['firm_id']);
        $this->applyGeoFilters($query, $filters);

        if (!empty($filters['item_id'])) {
            $itemsSummary = DB::table('purchase_items')
                ->where('purchase_items.item_id', $filters['item_id'])
                ->select(
                    'purchase_items.purchase_id',
                    DB::raw('SUM(purchase_items.subtotal + purchase_items.discount) as filtered_gross'),
                    DB::raw('SUM(purchase_items.discount) as filtered_discount'),
                    DB::raw('SUM(purchase_items.subtotal) as filtered_amount')
                )
                ->groupBy('purchase_items.purchase_id');

            if (!empty($filters['company_id'])) {
                $itemsSummary->join('items', 'purchase_items.item_id', '=', 'items.id')
                    ->where('items.company', $filters['company_id']);
            }

            $query->joinSub($itemsSummary, 'items_sum', 'purchases.id', '=', 'items_sum.purchase_id');

            $results = $query->select(
                'purchases.id',
                'purchases.invoice',
                'purchases.date',
                'accounts.title as account_name',
                'items_sum.filtered_gross as gross',
                'items_sum.filtered_discount as discount',
                'items_sum.filtered_amount as amount',
                'purchases.paid_amount',
                'purchases.status'
            )
            ->orderBy('purchases.date', 'desc')
            ->orderBy('purchases.id', 'desc')
            ->get();

            return $this->attachDiscPercent($this->transformToArray($results), 'discount', 'amount');
        }

        if (!empty($filters['company_id'])) {
            $query->whereExists(function ($q) use ($filters) {
                $q->select(DB::raw(1))
                    ->from('purchase_items')
                    ->join('items', 'purchase_items.item_id', '=', 'items.id')
                    ->whereRaw('purchase_items.purchase_id = purchases.id')
                    ->where('items.company', $filters['company_id']);
            });
        }

        $results = $query->select(
            'purchases.id',
            'purchases.invoice',
            'purchases.date',
            'accounts.title as account_name',
            'purchases.gross_total as gross',
            'purchases.discount_total as discount',
            'purchases.net_total as amount',
            'purchases.paid_amount',
            'purchases.status'
        )
        ->distinct()
        ->orderBy('purchases.date', 'desc')
        ->orderBy('purchases.id', 'desc')
        ->get();

        return $this->attachDiscPercent($this->transformToArray($results), 'discount', 'gross');
    }

    public function dateWise($fromDate, $toDate, $filters = [])
    {
        $query = DB::table('purchases')
            ->whereBetween('purchases.date', [$fromDate, $toDate]);

        $hasGeo = !empty($filters['area_id']) || !empty($filters['sub_area_id']) || !empty($filters['city_id']) || !empty($filters['province_id']);
        if ($hasGeo || !empty($filters['account_id'])) {
            $query->join('accounts', 'purchases.supplier_id', '=', 'accounts.id');
            if (!empty($filters['account_id'])) $query->where('purchases.supplier_id', $filters['account_id']);
            $this->applyGeoFilters($query, $filters);
        }
        if (!empty($filters['firm_id'])) $query->where('purchases.firm_id', $filters['firm_id']);

        if (!empty($filters['item_id'])) {
            $itemsSummary = DB::table('purchase_items')
                ->where('purchase_items.item_id', $filters['item_id'])
                ->select(
                    'purchase_items.purchase_id',
                    DB::raw('SUM(purchase_items.subtotal) as filtered_amount')
                )
                ->groupBy('purchase_items.purchase_id');

            if (!empty($filters['company_id'])) {
                $itemsSummary->join('items', 'purchase_items.item_id', '=', 'items.id')
                    ->where('items.company', $filters['company_id']);
            }

            $query->joinSub($itemsSummary, 'items_sum', 'purchases.id', '=', 'items_sum.purchase_id');

            $results = $query->select(
                'purchases.date',
                DB::raw('COUNT(DISTINCT purchases.id) as total_bills'),
                DB::raw('SUM(items_sum.filtered_amount) as total_amount')
            )
            ->groupBy('purchases.date')
            ->orderBy('purchases.date', 'asc')
            ->get();
        } else {
            $results = $query->select(
                'purchases.date',
                DB::raw('COUNT(*) as total_bills'),
                DB::raw('SUM(purchases.net_total) as total_amount')
            )
            ->groupBy('purchases.date')
            ->orderBy('purchases.date', 'asc')
            ->get();
        }

        return $results->map(function($row) {
            $dateObj = Carbon::parse($row->date);
            $row->date_display = strtoupper($dateObj->format('d M Y')) . ' ' . $dateObj->format('l');
            return (array)$row;
        })->toArray();
    }

    public function details($fromDate, $toDate, $filters = [])
    {
        $query = $this->getPurchaseItemsQuery($fromDate, $toDate)
            ->join('items', 'purchase_items.item_id', '=', 'items.id')
            ->join('accounts', 'purchases.supplier_id', '=', 'accounts.id');

        if (!empty($filters['account_id'])) $query->where('purchases.supplier_id', $filters['account_id']);
        if (!empty($filters['item_id'])) $query->where('purchase_items.item_id', $filters['item_id']);
        if (!empty($filters['company_id'])) $query->where('items.company', $filters['company_id']);
        $this->applyGeoFilters($query, $filters);

        $results = $query->select(
            'purchases.invoice',
            'purchases.date',
            'accounts.title as account_name',
            'items.title as product_name',
            'purchase_items.qty_carton as qty_full',
            'purchase_items.qty_pcs',
            'purchase_items.trade_price as tp',
            'purchase_items.trade_price as rate',
            'purchase_items.free_carton as b_full',
            'purchase_items.free_pcs as b_pcs',
            'purchase_items.discount as disc_1',
            DB::raw('0 as disc_2'),
            DB::raw('0 as tax_percent'),
            'purchase_items.gst_amount as tax_amt',
            'purchase_items.subtotal as amount'
        )
        ->orderBy('purchases.date', 'desc')
        ->get();

        return $this->attachDiscPercent($this->transformToArray($results), 'disc_1', 'amount');
    }

    public function invoiceDetails($fromDate, $toDate, $filters = [])
    {
        $query = $this->getPurchaseItemsQuery($fromDate, $toDate)
            ->join('items', 'purchase_items.item_id', '=', 'items.id')
            ->join('accounts', 'purchases.supplier_id', '=', 'accounts.id');

        if (!empty($filters['account_id'])) $query->where('purchases.supplier_id', $filters['account_id']);
        if (!empty($filters['item_id'])) $query->where('purchase_items.item_id', $filters['item_id']);
        if (!empty($filters['company_id'])) $query->where('items.company', $filters['company_id']);
        $this->applyGeoFilters($query, $filters);

        $results = $query->select(
            'purchases.invoice',
            'purchases.date',
            'accounts.title as account_name',
            'items.title as product_name',
            'purchase_items.qty_carton as qty_full',
            'purchase_items.qty_pcs',
            'purchase_items.trade_price as tp',
            'purchase_items.trade_price as rate',
            'purchase_items.free_carton as b_full',
            'purchase_items.free_pcs as b_pcs',
            'purchase_items.discount as disc_1',
            DB::raw('0 as disc_2'),
            DB::raw('0 as tax_percent'),
            'purchase_items.gst_amount as tax_amt',
            'purchase_items.subtotal as amount'
        )
        ->orderBy('purchases.date', 'desc')
        ->orderBy('purchases.invoice', 'desc')
        ->get();

        return $this->attachDiscPercent($this->transformToArray($results), 'disc_1', 'amount');
    }

    public function itemWise($fromDate, $toDate, $filters = [])
    {
        $query = $this->getPurchaseItemsQuery($fromDate, $toDate)
            ->join('items', 'purchase_items.item_id', '=', 'items.id');
        $hasGeo = !empty($filters['area_id']) || !empty($filters['sub_area_id']) || !empty($filters['city_id']) || !empty($filters['province_id']);
        if ($hasGeo || !empty($filters['account_id'])) {
            $query->join('accounts', 'purchases.supplier_id', '=', 'accounts.id');
            if (!empty($filters['account_id'])) $query->where('purchases.supplier_id', $filters['account_id']);
            $this->applyGeoFilters($query, $filters);
        }
        if (!empty($filters['item_id'])) $query->where('purchase_items.item_id', $filters['item_id']);
        if (!empty($filters['company_id'])) $query->where('items.company', $filters['company_id']);

        $results = $query->select(
            'items.id',
            'items.title as name',
            'items.packing_qty as packing',
            DB::raw('SUM(purchase_items.qty_carton) as qty_full'),
            DB::raw('SUM(purchase_items.qty_pcs) as qty_pcs'),
            DB::raw('SUM(purchase_items.total_pcs * purchase_items.trade_price) as gross_amount'),
            DB::raw('SUM(purchase_items.discount) as discount_amount'),
            DB::raw('SUM(purchase_items.subtotal) as net_amount')
        )
        ->groupBy('items.id', 'items.title', 'items.packing_qty')
        ->orderBy('net_amount', 'desc')
        ->get();

        return $this->attachDiscPercent($this->transformToArray($results), 'discount_amount', 'net_amount');
    }

    public function monthWise($fromDate, $toDate, $filters = [])
    {
        $query = $this->getPurchaseQuery($fromDate, $toDate)
            ->join('accounts', 'purchases.supplier_id', '=', 'accounts.id');
        if (!empty($filters['account_id'])) $query->where('purchases.supplier_id', $filters['account_id']);
        $this->applyGeoFilters($query, $filters);

        $results = $query->select(
            DB::raw("DATE_FORMAT(date, '%Y-%m') as month_key"),
            DB::raw("DATE_FORMAT(date, '%M %Y') as month_name"),
            'accounts.title as account_name',
            DB::raw('SUM(gross_total) as gross_amount'),
            DB::raw('SUM(discount_total) as discount_amount'),
            DB::raw('SUM(tax_total) as tax_amount'),
            DB::raw('SUM(net_total) as total_amount'),
            DB::raw('SUM(paid_amount) as paid_amount'),
            DB::raw('SUM(net_total - paid_amount) as balance')
        )
        ->groupBy('month_key', 'month_name', 'account_name')
        ->orderBy('month_key', 'asc')
        ->orderBy('account_name', 'asc')
        ->get();

        return $this->attachDiscPercent($this->transformToArray($results), 'discount_amount', 'gross_amount');
    }

    public function paymentWise($fromDate, $toDate, $filters = [])
    {
        $query = DB::table('accounts')
            ->join('account_types', 'accounts.type', '=', 'account_types.id')
            ->where('account_types.name', 'Supplier')
            ->leftJoin('areas', 'accounts.area_id', '=', 'areas.id');

        if (!empty($filters['account_id'])) $query->where('accounts.id', $filters['account_id']);
        $this->applyGeoFilters($query, $filters);

        // Range Purchases
        $purchases = DB::table('purchases')
            ->select('supplier_id', DB::raw('SUM(net_total) as range_purchase'))
            ->whereBetween('date', [$fromDate, $toDate])
            ->groupBy('supplier_id');

        // Range Payments
        $payments = DB::table('payments')
            ->select('account_id', DB::raw('SUM(amount + discount) as range_payment'))
            ->where('type', 'PAYMENT')
            ->where('cheque_status', '!=', 'Canceled')
            ->whereBetween('date', [$fromDate, $toDate])
            ->groupBy('account_id');

        $query->leftJoinSub($purchases, 'p', 'accounts.id', '=', 'p.supplier_id')
              ->leftJoinSub($payments, 'pay', 'accounts.id', '=', 'pay.account_id');

        // Filter for activity or existing balance
        $query->where(function($q) {
            $q->whereNotNull('p.range_purchase')
              ->orWhereNotNull('pay.range_payment');
        });

        $results = $query->select(
            'areas.name as area_name',
            'accounts.title as account_name',
            'accounts.telephone1 as contact',
            'accounts.id',
            DB::raw('IFNULL(p.range_purchase, 0) as total_purchase'),
            DB::raw('IFNULL(pay.range_payment, 0) as total_payment')
        )
        ->orderBy('accounts.title', 'asc')
        ->get();

        // Map current balance accurately using the Account model's logic
        $transformed = $results->map(function($row) {
            $account = \App\Models\Account::find($row->id);
            $balance = $account ? (float)$account->current_balance : 0;
            return [
                'area_name' => $row->area_name,
                'account_name' => $row->account_name,
                'contact' => $row->contact,
                'total_purchase' => $row->total_purchase,
                'total_payment' => $row->total_payment,
                'balance' => $balance * -1 // Supplier Payable shown as negative in reference
            ];
        });

        return $transformed->toArray();
    }

    public function calculate($reportId, $params)
    {
        $fromDate = $params['fromDate']->format('Y-m-d');
        $toDate = $params['toDate']->format('Y-m-d');
        
        $filters = [
            'account_id' => ($params['accountId'] ?? 'ALL') === 'ALL' ? null : $params['accountId'],
            'item_id' => ($params['itemId'] ?? 'ALL') === 'ALL' ? null : $params['itemId'],
            'firm_id' => ($params['firmId'] ?? 'ALL') === 'ALL' ? null : $params['firmId'],
            'company_id' => ($params['companyId'] ?? 'ALL') === 'ALL' ? null : $params['companyId'],
            'area_id' => ($params['areaId'] ?? 'ALL') === 'ALL' ? null : $params['areaId'],
            'sub_area_id' => ($params['subAreaId'] ?? 'ALL') === 'ALL' ? null : $params['subAreaId'],
            'province_id' => ($params['provinceId'] ?? 'ALL') === 'ALL' ? null : $params['provinceId'],
            'city_id' => ($params['cityId'] ?? 'ALL') === 'ALL' ? null : $params['cityId'],
        ];

        switch ($reportId) {
            case 'bill': $data = $this->billWise($fromDate, $toDate, $filters); break;
            case 'date': $data = $this->dateWise($fromDate, $toDate, $filters); break;
            case 'details': $data = $this->details($fromDate, $toDate, $filters); break;
            case 'invoice_details': $data = $this->invoiceDetails($fromDate, $toDate, $filters); break;
            case 'item': $data = $this->itemWise($fromDate, $toDate, $filters); break;
            case 'month': $data = $this->monthWise($fromDate, $toDate, $filters); break;
            case 'payment': $data = $this->paymentWise($fromDate, $toDate, $filters); break;
            default: $data = $this->billWise($fromDate, $toDate, $filters); break;
        }

        // Apply sorting if a sortBy parameter is present
        if (!empty($params['sortBy']) && $params['sortBy'] !== 'default') {
            $data = $this->sortData($data, $params['sortBy']);
        }

        return $data;
    }

    /**
     * Sort purchase report data based on chosen filter.
     */
    private function sortData($data, $sortBy)
    {
        $collection = collect($data);

        switch ($sortBy) {
            case 'amount_desc':
                return $collection->sortByDesc(function ($item) {
                    return $item['amount'] ?? $item['total_amount'] ?? $item['net_amount'] ?? 0;
                })->values()->toArray();
            case 'amount_asc':
                return $collection->sortBy(function ($item) {
                    return $item['amount'] ?? $item['total_amount'] ?? $item['net_amount'] ?? 0;
                })->values()->toArray();
            case 'gross_desc':
                return $collection->sortByDesc(function ($item) {
                    return $item['gross'] ?? $item['gross_amount'] ?? 0;
                })->values()->toArray();
            case 'gross_asc':
                return $collection->sortBy(function ($item) {
                    return $item['gross'] ?? $item['gross_amount'] ?? 0;
                })->values()->toArray();
            case 'discount_desc':
                return $collection->sortByDesc(function ($item) {
                    return $item['disc_percent'] ?? $item['discount'] ?? $item['discount_amount'] ?? 0;
                })->values()->toArray();
            case 'discount_asc':
                return $collection->sortBy(function ($item) {
                    return $item['disc_percent'] ?? $item['discount'] ?? $item['discount_amount'] ?? 0;
                })->values()->toArray();
            case 'paid_desc':
                return $collection->sortByDesc('paid_amount')->values()->toArray();
            case 'paid_asc':
                return $collection->sortBy('paid_amount')->values()->toArray();
            case 'qty_desc':
                return $collection->sortByDesc('qty_full')->values()->toArray();
            case 'qty_asc':
                return $collection->sortBy('qty_full')->values()->toArray();
            case 'bills_desc':
                return $collection->sortByDesc('total_bills')->values()->toArray();
            case 'bills_asc':
                return $collection->sortBy('total_bills')->values()->toArray();
            case 'date_desc':
                return $collection->sortByDesc(function ($item) {
                    return $item['date'] ?? $item['month_key'] ?? '';
                })->values()->toArray();
            case 'date_asc':
                return $collection->sortBy(function ($item) {
                    return $item['date'] ?? $item['month_key'] ?? '';
                })->values()->toArray();
            case 'name_asc':
                return $collection->sortBy(function ($item) {
                    return $item['account_name'] ?? $item['name'] ?? '';
                }, SORT_NATURAL | SORT_FLAG_CASE)->values()->toArray();
            case 'name_desc':
                return $collection->sortByDesc(function ($item) {
                    return $item['account_name'] ?? $item['name'] ?? '';
                }, SORT_NATURAL | SORT_FLAG_CASE)->values()->toArray();
            case 'product_name_asc':
                return $collection->sortBy('product_name', SORT_NATURAL | SORT_FLAG_CASE)->values()->toArray();
            case 'product_name_desc':
                return $collection->sortByDesc('product_name', SORT_NATURAL | SORT_FLAG_CASE)->values()->toArray();
            case 'area_name_asc':
                return $collection->sortBy('area_name', SORT_NATURAL | SORT_FLAG_CASE)->values()->toArray();
            case 'area_name_desc':
                return $collection->sortByDesc('area_name', SORT_NATURAL | SORT_FLAG_CASE)->values()->toArray();
            case 'total_purchase_desc':
                return $collection->sortByDesc('total_purchase')->values()->toArray();
            case 'total_purchase_asc':
                return $collection->sortBy('total_purchase')->values()->toArray();
            case 'total_payment_desc':
                return $collection->sortByDesc('total_payment')->values()->toArray();
            case 'total_payment_asc':
                return $collection->sortBy('total_payment')->values()->toArray();
            case 'balance_desc':
                return $collection->sortByDesc('balance')->values()->toArray();
            case 'balance_asc':
                return $collection->sortBy('balance')->values()->toArray();
            default:
                return $data;
        }
    }

    private function applyGeoFilters($query, $filters)
    {
        if (!empty($filters['sub_area_id'])) {
            $query->where('accounts.subarea_id', $filters['sub_area_id']);
        } elseif (!empty($filters['area_id'])) {
            $query->where('accounts.area_id', $filters['area_id']);
        } elseif (!empty($filters['city_id'])) {
            $query->where('accounts.city_id', $filters['city_id']);
        } elseif (!empty($filters['province_id'])) {
            $query->where('accounts.province_id', $filters['province_id']);
        }
        return $query;
    }
}
