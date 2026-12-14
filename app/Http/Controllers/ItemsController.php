<?php

namespace App\Http\Controllers;

use App\Models\Items;
use App\Models\ItemCategory;
use App\Models\Account;
use App\Models\ItemImage;
use App\Services\OfferListSyncService;
use App\Services\ItemsBulkUploadService;
use App\Exports\ItemsSampleExport;
use Maatwebsite\Excel\Facades\Excel;
use Illuminate\Http\Request;
use Inertia\Inertia;

use Illuminate\Routing\Controllers\HasMiddleware;
use Illuminate\Routing\Controllers\Middleware;

class ItemsController extends Controller implements HasMiddleware
{
    public static function middleware(): array
    {
        return [
            new Middleware('permission:view stock', only: ['index', 'show', 'getNextCode', 'searchSuggestions']),
            new Middleware('permission:manage stock', only: ['create', 'store', 'edit', 'update', 'toggleActive', 'bulkUpload', 'downloadSample', 'previewBulkUpload', 'processBulkImport', 'updateOpeningStock']),
        ];
    }
    public function index(Request $request)
    {
        $hasFilters = ($request->has('category_id') && $request->category_id && $request->category_id !== 'all') ||
            ($request->has('company_id') && $request->company_id && $request->company_id !== 'all') ||
            ($request->has('status') && $request->status && $request->status !== 'all') ||
            ($request->has('stock_status') && $request->stock_status && $request->stock_status !== 'all') ||
            ($request->has('search') && $request->search);

        $query = Items::with([
            'category:id,name',
            'companyAccount:id,title',
            'images:id,item_id,image_path,is_primary,sort_order',
        ]);

        // Filter by Category
        if ($request->has('category_id') && $request->category_id && $request->category_id !== 'all') {
            $query->where('category', $request->category_id);
        }

        // Filter by Company
        if ($request->has('company_id') && $request->company_id && $request->company_id !== 'all') {
            $query->where('company', $request->company_id);
        }

        // Filter by Status
        if ($request->has('status') && $request->status !== 'all') {
            if ($request->status === 'active') {
                $query->where('is_active', 1);
            } elseif ($request->status === 'inactive') {
                $query->where('is_active', 0);
            }
        }

        // Filter by Search (Code, Title, Company Category)
        if ($request->has('search') && $request->search) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('code', 'like', '%' . $search . '%')
                    ->orWhere('title', 'like', '%' . $search . '%')
                    ->orWhereHas('companyAccount', function($qC) use ($search) {
                        $qC->where('title', 'like', '%' . $search . '%');
                    })
                    ->orWhereHas('category', function($qCat) use ($search) {
                        $qCat->where('name', 'like', '%' . $search . '%');
                    });
            });
            // Prefix priority sorting
            $query->orderByRaw('CASE WHEN title LIKE ? THEN 1 ELSE 2 END', [$search . '%'])
                  ->orderBy('title', 'asc');
        } else {
            // Default alphabetical sorting
            $query->orderBy('title', 'asc');
        }

        $colsToSelect = [
            'id',
            'code',
            'title',
            'company',
            'category',
            'type',
            'trade_price',
            'retail',
            'retail_tp_diff',
            'discount',
            'pt2',
            'pt3',
            'pt4',
            'pt5',
            'pt6',
            'pt7',
            'scheme',
            'scheme2',
            'stock_1',
            'stock_2',
            'reorder_level',
            'packing_qty',
            'is_import',
            'is_active',
            'created_at',
        ];

        if (!$hasFilters && !$request->boolean('all')) {
            $items = (clone $query)->take(100)->get($colsToSelect);
        } else {
            $items = (clone $query)->get($colsToSelect);
        }

        // Attach real-time ledger balance and carton breakdown to displayed items
        \App\Services\StockService::attachRealtimeBalances($items);

        // Filter by Stock Status (evaluated dynamically from real-time available stock)
        if ($request->has('stock_status') && $request->stock_status && $request->stock_status !== 'all') {
            $stockStatus = $request->stock_status;
            $items = $items->filter(function ($item) use ($stockStatus) {
                $avail = (float)($item->available_stock ?? 0);
                $reorder = (float)($item->reorder_level ?? 0);
                if ($stockStatus === 'out_of_stock') {
                    return $avail <= 0;
                } elseif ($stockStatus === 'low_stock') {
                    return $avail <= $reorder && $avail > 0;
                } elseif ($stockStatus === 'in_stock') {
                    return $avail > 0;
                }
                return true;
            })->values();
        }

        // Calculate Summary across all items (or filtered items when filters active)
        if ($hasFilters || $request->boolean('all')) {
            $summaryItems = $items;
        } else {
            $summaryItems = Items::select([
                'id', 'trade_price', 'reorder_level', 'packing_qty', 'is_active', 'stock_1', 'stock_2'
            ])->get();
            \App\Services\StockService::attachRealtimeBalances($summaryItems);
        }

        $totalItems = $summaryItems->count();
        $activeItems = $summaryItems->where('is_active', true)->count();
        $outOfStock = 0;
        $lowStock = 0;
        $stockValue = 0.0;

        foreach ($summaryItems as $item) {
            $avail = (float)($item->available_stock ?? 0);
            $reorder = (float)($item->reorder_level ?? 0);
            $packing = max(1, (int)($item->packing_qty ?: 1));
            $tp = (float)($item->trade_price ?? 0);

            if ($avail <= 0) {
                $outOfStock++;
            } elseif ($avail <= $reorder) {
                $lowStock++;
            }

            if ($avail > 0) {
                $stockValue += ($avail / $packing) * $tp;
            }
        }

        $summary = [
            'total_items' => $totalItems,
            'active_items' => $activeItems,
            'stock_value' => round($stockValue, 2),
            'out_of_stock' => $outOfStock,
            'low_stock' => $lowStock,
        ];

        $categories = ItemCategory::select('id', 'name')->get();
        $companies = Account::whereHas('accountType', function ($q) {
            $q->whereIn('name', ['Company']);
        })->orderBy('title')->get(['id', 'title']);

        return Inertia::render("setup/items/index", [
            'items' => $items,
            'categories' => $categories,
            'companies' => $companies,
            'filters' => $request->all(['category_id', 'company_id', 'status', 'stock_status', 'search', 'all']),
            'summary' => $summary,
            'isLimited' => !$hasFilters && !$request->boolean('all'),
        ]);
    }
    public function create()
    {
        $categories = ItemCategory::all();
        $companies = Account::with('accountType')
            ->whereHas('accountType', function ($q) {
                $q->whereIn('name', ['Company']);
            })
            ->get();

        return Inertia::render("setup/items/create", [
            'categories' => $categories,
            'companies' => $companies
        ]);
    }
    public function store(Request $request)
    {
        // dd($request->all());
        $validated = $request->validate([
            'date' => 'nullable|date',
            'code' => 'nullable|string|max:255',
            'title' => 'required|string|max:255|unique:items,title',
            'short_name' => 'nullable|string|max:255',
            'company' => 'required|exists:accounts,id',

            // Pricing
            'trade_price' => 'required|numeric',
            'retail' => 'required|numeric',
            'retail_tp_diff' => 'nullable|numeric',

            // Inventory & Packing
            'reorder_level' => 'required|numeric',
            'packing_qty' => 'required|numeric',
            'packing_size' => 'required|string|max:255',
            'pcs' => 'nullable|numeric',

            // Selects
            'formation' => 'nullable|string|max:255',
            'type' => 'nullable|string|max:255',
            'category' => 'required|exists:item_categories,id',
            'shelf' => 'nullable|string|max:255',

            // GST
            'gst_percent' => 'nullable|numeric',
            'gst_amount' => 'nullable|numeric',

            // Advanced Tax
            'adv_tax_filer' => 'nullable|numeric',
            'adv_tax_non_filer' => 'nullable|numeric',
            'adv_tax_manufacturer' => 'nullable|numeric',

            // Right Section
            'discount' => 'nullable|numeric',
            'packing_full' => 'nullable|numeric',
            'packing_pcs' => 'nullable|numeric',
            'limit_pcs' => 'nullable|numeric',
            'order_qty' => 'nullable|numeric',
            'weight' => 'nullable|numeric',

            // Stock
            'stock_1' => 'nullable|numeric',
            'stock_2' => 'nullable|numeric',

            // Checkboxes
            'is_import' => 'boolean',
            'is_fridge' => 'boolean',
            'is_active' => 'boolean',
            'is_recipe' => 'boolean',

            // P.T.
            'pt2' => 'nullable|numeric',
            'pt3' => 'nullable|numeric',
            'pt4' => 'nullable|numeric',
            'pt5' => 'nullable|numeric',
            'pt6' => 'nullable|numeric',
            'pt7' => 'nullable|numeric',
            'scheme' => 'nullable|string|max:255',
            'scheme2' => 'nullable|string|max:255',
            'images' => 'nullable|array',
            'images.*' => 'image|mimes:jpeg,png,jpg,gif,webp|max:5120',
            'primary_new_index' => 'nullable|numeric',
        ], [
            'title.unique' => 'Item name already exists.',
        ]);

        // ✅ Create item
        $item = Items::create($validated);

        if ($request->hasFile('images')) {
            $uploadedFiles = $request->file('images');
            if (!is_array($uploadedFiles)) $uploadedFiles = [$uploadedFiles];

            foreach ($uploadedFiles as $index => $image) {
                if ($image && $image->isValid()) {
                    // Manual validation check for security
                    $ext = strtolower($image->getClientOriginalExtension());
                    if (in_array($ext, ['jpeg', 'png', 'jpg', 'gif', 'webp']) && $image->getSize() <= 5242880) {
                        $path = $image->store('items', 'public');
                        
                        $isPrimary = false;
                        if ($request->filled('primary_new_index') && (int)$request->primary_new_index === $index) {
                            $isPrimary = true;
                        } elseif (!$request->filled('primary_new_index') && $index === 0) {
                            $isPrimary = true;
                        }

                        ItemImage::create([
                            'item_id' => $item->id,
                            'image_path' => 'storage/' . $path,
                            'is_primary' => $isPrimary,
                            'sort_order' => $index,
                        ]);
                    }
                }
            }
        }

        return redirect()->route('items.index')->with('success', 'Item created successfully');
    }

    public function edit($id)
    {
        $item = Items::findOrFail($id);
        $categories = ItemCategory::all();
        $companies = Account::with('accountType')
            ->whereHas('accountType', function ($q) {
                $q->whereIn('name', ['Company']);
            })
            ->get();

        // Pagination logic (same as show)
        $prevId = Items::where('id', '>', $id)->orderBy('id', 'asc')->value('id');
        $nextId = Items::where('id', '<', $id)->orderBy('id', 'desc')->value('id');
        $totalCount = Items::count();
        $currentIndex = Items::where('id', '>', $id)->count() + 1;

        return Inertia::render("setup/items/edit", [
            'item' => $item->load('images'),
            'categories' => $categories,
            'companies' => $companies,
            'pagination' => [
                'prev_id' => $prevId,
                'next_id' => $nextId,
                'current' => $currentIndex,
                'total' => $totalCount,
            ]
        ]);
    }
    //update
    public function update(Request $request, $id)
    {
        $item = Items::findOrFail($id);
        $validated = $request->validate([
            'date' => 'nullable|date',
            'code' => 'nullable|string|max:255',
            'title' => 'required|string|max:255|unique:items,title,' . $id,
            'short_name' => 'nullable|string|max:255',
            'company' => 'required|exists:accounts,id',

            // Pricing
            'trade_price' => 'required|numeric',
            'retail' => 'required|numeric',
            'retail_tp_diff' => 'nullable|numeric',

            // Inventory & Packing
            'reorder_level' => 'required|numeric',
            'packing_qty' => 'required|numeric',
            'packing_size' => 'required|string|max:255',
            'pcs' => 'nullable|numeric',

            // Selects
            'formation' => 'nullable|string|max:255',
            'type' => 'nullable|string|max:255',
            'category' => 'required|exists:item_categories,id',
            'shelf' => 'nullable|string|max:255',

            // GST
            'gst_percent' => 'nullable|numeric',
            'gst_amount' => 'nullable|numeric',

            // Advanced Tax
            'adv_tax_filer' => 'nullable|numeric',
            'adv_tax_non_filer' => 'nullable|numeric',
            'adv_tax_manufacturer' => 'nullable|numeric',

            // Right Section
            'discount' => 'nullable|numeric',
            'packing_full' => 'nullable|numeric',
            'packing_pcs' => 'nullable|numeric',
            'limit_pcs' => 'nullable|numeric',
            'order_qty' => 'nullable|numeric',
            'weight' => 'nullable|numeric',

            // Stock
            'stock_1' => 'nullable|numeric',
            'stock_2' => 'nullable|numeric',

            // Checkboxes
            'is_import' => 'boolean',
            'is_fridge' => 'boolean',
            'is_active' => 'boolean',
            'is_recipe' => 'boolean',

            // P.T.
            'pt2' => 'nullable|numeric',
            'pt3' => 'nullable|numeric',
            'pt4' => 'nullable|numeric',
            'pt5' => 'nullable|numeric',
            'pt6' => 'nullable|numeric',
            'pt7' => 'nullable|numeric',
            'scheme' => 'nullable|string|max:255',
            'scheme2' => 'nullable|string|max:255',
            'images' => 'nullable|array',
            'images.*' => 'image|mimes:jpeg,png,jpg,gif,webp|max:5120',
            'deleted_images' => 'nullable|array',
            'deleted_images.*' => 'numeric',
            'primary_image_id' => 'nullable|numeric',
            'primary_new_index' => 'nullable|numeric',
        ], [
            'title.unique' => 'Item name already exists.',
        ]);
        $item->update($validated);

        // Check if price, tier, packing, or scheme fields changed and sync active live offers safely
        $priceFields = ['trade_price', 'retail', 'pt2', 'pt3', 'pt4', 'pt5', 'pt6', 'pt7', 'packing_qty', 'scheme', 'scheme2'];
        $hasPriceChanged = false;
        foreach ($priceFields as $field) {
            if ($item->wasChanged($field)) {
                $hasPriceChanged = true;
                break;
            }
        }

        if ($hasPriceChanged || $request->boolean('sync_live_offers')) {
            app(OfferListSyncService::class)->syncItemPricesForActiveOffers($item, true);
        }

        // Handle deletions
        if ($request->has('deleted_images')) {
            $imagesToDelete = ItemImage::whereIn('id', $request->deleted_images)->where('item_id', $item->id)->get();
            foreach ($imagesToDelete as $img) {
                // Delete using storage facade
                $diskPath = str_replace('storage/', '', $img->image_path);
                if (\Illuminate\Support\Facades\Storage::disk('public')->exists($diskPath)) {
                    \Illuminate\Support\Facades\Storage::disk('public')->delete($diskPath);
                }
                $img->delete();
            }
        }

        // Handle Primary Image Designation
        if ($request->filled('primary_image_id') || $request->filled('primary_new_index')) {
            ItemImage::where('item_id', $item->id)->update(['is_primary' => false]);
            
            if ($request->filled('primary_image_id')) {
                ItemImage::where('id', $request->primary_image_id)
                         ->where('item_id', $item->id)
                         ->update(['is_primary' => true]);
            }
        }

        // Handle new uploads
        if ($request->hasFile('images')) {
            $currentCount = $item->images()->count();
            $uploadedFiles = $request->file('images');
            
            // Ensure we are iterating over an array
            if (!is_array($uploadedFiles)) {
                $uploadedFiles = [$uploadedFiles];
            }

            foreach ($uploadedFiles as $index => $image) {
                if ($image && $image->isValid()) {
                    // Manual validation check for security
                    $ext = strtolower($image->getClientOriginalExtension());
                    if (in_array($ext, ['jpeg', 'png', 'jpg', 'gif', 'webp']) && $image->getSize() <= 5242880) {
                        $path = $image->store('items', 'public');
                        
                        $isPrimary = false;
                        if ($request->filled('primary_new_index') && (int)$request->primary_new_index === $index) {
                            $isPrimary = true;
                        } elseif (!$request->filled('primary_image_id') && !$request->filled('primary_new_index') && $currentCount === 0 && $index === 0) {
                            $isPrimary = true;
                        }

                        ItemImage::create([
                            'item_id' => $item->id,
                            'image_path' => 'storage/' . $path,
                            'is_primary' => $isPrimary,
                            'sort_order' => $currentCount + $index,
                        ]);
                    }
                }
            }
        }

        return redirect()->route('items.index')->with('success', 'Item updated successfully');
    }
    //show
    //show
    public function show($id)
    {
        $item = Items::with(['category', 'images'])->findOrFail($id);

        // 1. Purchase Analysis
        // We need to aggregate all PurchaseItems for this item
        $purchaseStats = \App\Models\PurchaseItem::where('item_id', $id)
            ->selectRaw('
                COUNT(*) as count,
                SUM(total_pcs) as total_qty_pcs,
                SUM(subtotal) as total_value,
                AVG(trade_price) as avg_price
            ')
            ->first();

        // 2. Sales Analysis
        $saleStats = \App\Models\SalesItem::where('item_id', $id)
            ->selectRaw('
                COUNT(*) as count,
                SUM(total_pcs) as total_qty_pcs,
                SUM(subtotal) as total_value,
                SUM(subtotal) / NULLIF(SUM(total_pcs), 0) as real_avg_price
            ')
            ->first();

        // 3. Profit Calculation
        // Weighted Average Cost (WAC) per PC
        $totalPurchasedValue = $purchaseStats->total_value ?? 0;
        $totalPurchasedQty = $purchaseStats->total_qty_pcs ?? 0;

        // Fallback to current trade_price if no history
        $avgCostPerPc = $totalPurchasedQty > 0
            ? $totalPurchasedValue / $totalPurchasedQty
            : ($item->trade_price ?? 0);

        // Cost of Goods Sold (COGS) = Sold Qty * Avg Cost
        $totalSoldQty = $saleStats->total_qty_pcs ?? 0;
        $cogs = $totalSoldQty * $avgCostPerPc;

        // Gross Profit = Total Sales Revenue - COGS
        $totalSalesRevenue = $saleStats->total_value ?? 0;
        $grossProfit = $totalSalesRevenue - $cogs;

        // Profit Margin %
        $margin = $totalSalesRevenue > 0 ? ($grossProfit / $totalSalesRevenue) * 100 : 0;

        // 4. Recent Transactions (for timeline)
        $recentPurchases = \App\Models\Purchase::whereHas('items', function ($q) use ($id) {
            $q->where('item_id', $id);
        })->with(['supplier'])->latest()->take(5)->get();

        $recentSales = \App\Models\Sales::whereHas('items', function ($q) use ($id) {
            $q->where('item_id', $id);
        })->with(['customer'])->latest()->take(5)->get();

        // Prepare stats object
        $stats = [
            'purchase' => [
                'count' => $purchaseStats->count ?? 0,
                'total_qty_pcs' => $purchaseStats->total_qty_pcs ?? 0,
                'total_value' => $purchaseStats->total_value ?? 0,
                'avg_cost' => $avgCostPerPc,
            ],
            'sale' => [
                'count' => $saleStats->count ?? 0,
                'total_qty_pcs' => $saleStats->total_qty_pcs ?? 0,
                'total_value' => $saleStats->total_value ?? 0,
                'avg_price' => $saleStats->real_avg_price ?? 0,
            ],
            'profit' => [
                'cogs' => $cogs,
                'gross_profit' => $grossProfit,
                'margin' => $margin,
                'profit_per_pc' => ($totalSoldQty > 0) ? ($grossProfit / $totalSoldQty) : 0
            ]
        ];

        // 5. Pagination (for Next/Prev navigation)
        $prevId = Items::where('id', '>', $id)->orderBy('id', 'asc')->value('id');
        $nextId = Items::where('id', '<', $id)->orderBy('id', 'desc')->value('id');
        $totalCount = Items::count();
        $currentIndex = Items::where('id', '>', $id)->count() + 1;

        return Inertia::render("setup/items/show", [
            'item' => $item,
            'stats' => $stats,
            'recentPurchases' => $recentPurchases,
            'recentSales' => $recentSales,
            'pagination' => [
                'prev_id' => $prevId,
                'next_id' => $nextId,
                'current' => $currentIndex,
                'total' => $totalCount,
            ]
        ]);
    }
    public function getNextCode(Request $request)
    {
        $categoryId = $request->query('category_id');
        if (!$categoryId) {
            return response()->json(['code' => '']);
        }

        $category = ItemCategory::find($categoryId);
        if (!$category) {
            return response()->json(['code' => '']);
        }

        // Get category code prefix
        $prefix = $category->code ? strtoupper($category->code) : strtoupper(substr(preg_replace('/[^A-Za-z0-9]/', '', $category->name), 0, 3));

        // Find latest item in this category
        $latestItem = Items::where('category', $categoryId)
            ->where('code', 'like', $prefix . '-%')
            ->orderBy('id', 'desc')
            ->first();

        if (!$latestItem) {
            return response()->json(['code' => $prefix . '-001']);
        }

        // Extract and increment numeric part
        if (preg_match('/-(\d+)$/', $latestItem->code, $matches)) {
            $number = intval($matches[1]);
            $nextCode = $prefix . '-' . str_pad($number + 1, 3, '0', STR_PAD_LEFT);
            return response()->json(['code' => $nextCode]);
        }

        return response()->json(['code' => $prefix . '-001']);
    }


    public function toggleActive($id)
    {
        $item = Items::findOrFail($id);
        $item->is_active = !$item->is_active;
        $item->save();

        return redirect()->route('items.index')->with('success', 'Item status updated successfully');
    }

    public function searchSuggestions(Request $request)
    {
        $query = $request->query('query', '');
        // Trim and normalize spaces
        $query = preg_replace('/\s+/', ' ', trim($query));
        $excludeId = $request->query('exclude_id');

        if (strlen($query) < 2) {
            return response()->json([]);
        }

        $items = Items::with(['category', 'companyAccount', 'images'])
            ->where('title', 'like', '%' . $query . '%')
            ->when($excludeId, function ($q) use ($excludeId) {
                return $q->where('id', '!=', $excludeId);
            })
            ->orderByRaw("CASE 
                WHEN title LIKE ? THEN 1 
                ELSE 2 
            END", [$query . '%'])
            ->limit(8)
            ->get();

        $results = $items->map(function ($item) {
            $cat = $item->getRelation('category');
            return [
                'id' => $item->id,
                'title' => $item->title,
                'code' => $item->code,
                'image' => $item->primary_image_url,
                'category' => $cat ? $cat->name : null,
                'company' => $item->companyAccount ? $item->companyAccount->title : null,
            ];
        });

        return response()->json($results);
    }

    public function bulkUpload()
    {
        $categories = ItemCategory::select(['id', 'name'])->get();
        $companies = Account::with('accountType')
            ->whereHas('accountType', function ($q) {
                $q->whereIn('name', ['Company']);
            })
            ->get();

        return Inertia::render("setup/items/bulk-upload", [
            'categories' => $categories,
            'companies' => $companies,
        ]);
    }

    public function downloadSample(Request $request)
    {
        $format = strtolower($request->query('format', 'xlsx'));
        $filename = 'items_bulk_upload_sample.' . ($format === 'csv' ? 'csv' : 'xlsx');
        $writerType = $format === 'csv' ? \Maatwebsite\Excel\Excel::CSV : \Maatwebsite\Excel\Excel::XLSX;

        return Excel::download(new ItemsSampleExport(), $filename, $writerType);
    }

    public function previewBulkUpload(Request $request, ItemsBulkUploadService $service)
    {
        $request->validate([
            'file' => 'required|file|mimes:xlsx,xls,csv,txt|max:10240',
        ], [
            'file.required' => 'Please select a CSV or Excel file to upload.',
            'file.mimes' => 'The file must be a CSV or Excel spreadsheet (.xlsx, .xls, .csv).',
            'file.max' => 'The file size cannot exceed 10 MB.',
        ]);

        $file = $request->file('file');
        $result = $service->preview($file);

        return response()->json($result);
    }

    public function processBulkImport(Request $request, ItemsBulkUploadService $service)
    {
        $validated = $request->validate([
            'rows' => 'required|array|min:1',
            'rows.*.title' => 'required|string|max:255',
            'rows.*.category_id' => 'required|exists:item_categories,id',
            'rows.*.company_id' => 'required|exists:accounts,id',
            'rows.*.trade_price' => 'required|numeric|min:0',
            'rows.*.retail' => 'required|numeric|min:0',
            'rows.*.packing_qty' => 'required|numeric|min:1',
            'rows.*.packing_size' => 'required|string|max:255',
            'rows.*.reorder_level' => 'required|numeric|min:0',
            'rows.*.code' => 'nullable|string|max:255',
            'rows.*.short_name' => 'nullable|string|max:255',
            'rows.*.formation' => 'nullable|string|max:255',
            'rows.*.type' => 'nullable|string|max:255',
            'rows.*.shelf' => 'nullable|string|max:255',
            'rows.*.pcs' => 'nullable|numeric',
            'rows.*.limit_pcs' => 'nullable|numeric',
            'rows.*.order_qty' => 'nullable|numeric',
            'rows.*.weight' => 'nullable|numeric',
            'rows.*.stock_1' => 'nullable|numeric',
            'rows.*.stock_2' => 'nullable|numeric',
            'rows.*.pt2' => 'nullable|numeric',
            'rows.*.pt3' => 'nullable|numeric',
            'rows.*.pt4' => 'nullable|numeric',
            'rows.*.pt5' => 'nullable|numeric',
            'rows.*.pt6' => 'nullable|numeric',
            'rows.*.pt7' => 'nullable|numeric',
            'rows.*.scheme' => 'nullable|string|max:255',
            'rows.*.scheme2' => 'nullable|string|max:255',
            'rows.*.discount' => 'nullable|numeric',
            'rows.*.gst_percent' => 'nullable|numeric',
            'rows.*.gst_amount' => 'nullable|numeric',
            'rows.*.adv_tax_filer' => 'nullable|numeric',
            'rows.*.adv_tax_non_filer' => 'nullable|numeric',
            'rows.*.adv_tax_manufacturer' => 'nullable|numeric',
            'rows.*.is_import' => 'nullable',
            'rows.*.is_fridge' => 'nullable',
            'rows.*.is_recipe' => 'nullable',
            'rows.*.is_active' => 'nullable',
        ]);

        $result = $service->import($validated['rows']);

        return response()->json([
            'message' => "Successfully imported {$result['success_count']} item(s).",
            'result' => $result,
        ]);
    }

    /**
     * Update baseline opening stock for an item and recalculate on-hand balance.
     */
    public function updateOpeningStock(Request $request, $id)
    {
        $item = Items::findOrFail($id);

        $validated = $request->validate([
            'stock_1' => 'required|integer|min:0',
            'stock_2' => 'required|integer|min:0',
            'trade_price' => 'sometimes|required|numeric|min:0',
            'retail' => 'sometimes|required|numeric|min:0',
            'retail_tp_diff' => 'nullable|numeric',
            'discount' => 'nullable|numeric',
            'pt2' => 'nullable|numeric',
            'pt3' => 'nullable|numeric',
            'pt4' => 'nullable|numeric',
            'pt5' => 'nullable|numeric',
            'pt6' => 'nullable|numeric',
            'pt7' => 'nullable|numeric',
            'scheme' => 'nullable|string|max:255',
            'scheme2' => 'nullable|string|max:255',
        ]);

        $item->stock_1 = (int)$validated['stock_1'];
        $item->stock_2 = (int)$validated['stock_2'];

        $financialFields = [
            'trade_price',
            'retail',
            'retail_tp_diff',
            'discount',
            'pt2',
            'pt3',
            'pt4',
            'pt5',
            'pt6',
            'pt7',
            'scheme',
            'scheme2',
        ];

        foreach ($financialFields as $field) {
            if (array_key_exists($field, $validated)) {
                $item->{$field} = $validated[$field];
            }
        }

        $item->save();

        // Sync active live offers safely if any pricing tier or scheme changed
        $priceFields = ['trade_price', 'retail', 'pt2', 'pt3', 'pt4', 'pt5', 'pt6', 'pt7', 'scheme', 'scheme2'];
        $hasPriceChanged = false;
        foreach ($priceFields as $field) {
            if ($item->wasChanged($field)) {
                $hasPriceChanged = true;
                break;
            }
        }

        if ($hasPriceChanged) {
            app(OfferListSyncService::class)->syncItemPricesForActiveOffers($item, true);
        }

        // Attach updated real-time balances for this item
        $collection = collect([$item]);
        \App\Services\StockService::attachRealtimeBalances($collection);
        $updatedItem = $collection->first();

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => "Item {$item->title} updated successfully.",
                'item' => $updatedItem,
            ]);
        }

        return redirect()->back()->with('success', "Item {$item->title} updated successfully.");
    }
}
