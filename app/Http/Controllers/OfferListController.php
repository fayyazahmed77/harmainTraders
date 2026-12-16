<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Items;
use App\Models\ItemCategory;
use App\Models\Account;
use App\Models\PriceOfferTo;
use App\Models\OfferList;
use App\Models\OfferSlider;
use App\Models\Firm;
use App\Services\OfferListSyncService;
use App\Services\StockService;
use Inertia\Inertia;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Auth;

use Illuminate\Routing\Controllers\HasMiddleware;
use Illuminate\Routing\Controllers\Middleware;

class OfferListController extends Controller implements HasMiddleware
{
    public static function middleware(): array
    {
        return [
            new Middleware('permission:view sales', only: ['index', 'view', 'pdf', 'download']),
            new Middleware('permission:create sales', only: ['create', 'store', 'toggleLive', 'syncPrices', 'updatePromo', 'storeSlider', 'toggleSlider', 'reorderSliders', 'destroySlider']),
            new Middleware('permission:delete sales', only: ['destroy']),
        ];
    }
    //index
    public function index()
    {
        $offers = PriceOfferTo::with(['account:id,title,code', 'firm:id,name', 'user:id,name', 'messageLine:id,messageline'])
            ->withCount('items')
            ->orderBy('id', 'desc')
            ->get()
            ->each(function ($offer) {
                if ($offer->relationLoaded('account') && $offer->account) {
                    $offer->account->setHidden(['current_balance', 'guest_link', 'image_url']);
                }
            });

        $firms = Firm::where('status', 1)->select('id', 'name')->get();
        $sliders = OfferSlider::orderBy('sort_order')->orderBy('id')->get();

        return inertia('daily/offerlist/index', [
            'offers'  => $offers,
            'firms'   => $firms,
            'sliders' => $sliders,
        ]);
    }
    //create
    public function create()
    {
        // Load all active items with lightweight column selection
        $items = Items::where('is_active', 1)
            ->with(['companyAccount:id,title'])
            ->select(
                'id', 'date', 'code', 'title', 'short_name', 'company',
                'trade_price', 'retail', 'retail_tp_diff', 'reorder_level',
                'packing_qty', 'packing_size', 'pcs', 'type', 'category',
                'gst_percent', 'gst_amount', 'discount', 'stock_1', 'stock_2',
                'is_active', 'pt2', 'pt3', 'pt4', 'pt5', 'pt6', 'pt7',
                'scheme', 'scheme2'
            )
            ->orderBy('title')
            ->get();

        // Attach true real-time ledger balances (Opening + Purchases + Sales Returns - Sales - Purchase Returns)
        StockService::attachRealtimeBalances($items);

        $categories = ItemCategory::where('status', 'active')->get();
        $accounts = Account::select('id', 'title', 'item_category')->whereHas('accountType', function ($q) {
            $q->where('name', 'Customers');
        })
            ->get()
            ->each(function ($acc) {
                $acc->setHidden(['current_balance', 'guest_link', 'image_url']);
            });

        $messageLines = \App\Models\MessageLine::whereJsonContains('category', 'Offer List')
            ->where('status', 'active')
            ->get();

        $firms = Firm::where('status', 1)->get();

        $companies = Account::select('id', 'title')->whereHas('accountType', function ($q) {
            $q->where('name', 'Company');
        })
            ->orderBy('title')
            ->get()
            ->each(function ($comp) {
                $comp->setHidden(['current_balance', 'guest_link', 'image_url']);
            });

        return Inertia::render("daily/offerlist/create", [
            'items' => $items,
            'categories' => $categories,
            'accounts' => $accounts,
            'messageLines' => $messageLines,
            'firms' => $firms,
            'companies' => $companies,
        ]);
    }

    //store
    public function store(Request $request)
    {
        $request->validate([
            'account_id' => 'nullable|exists:accounts,id',
            'firm_id' => 'nullable|exists:firms,id',
            'date' => 'required|date',
            'price_type' => 'required',
            'carton_tier' => 'nullable|integer|min:1|max:7',
            'loose_tier' => 'nullable|integer|min:1|max:7',
            'market_tier' => 'nullable|integer|min:1|max:7',
            'items' => 'required|array|min:1',
            'items.*.item_id' => 'required|exists:items,id',
            'items.*.price' => 'required|numeric',
            'message_line_id' => 'nullable|integer',
        ]);

        DB::beginTransaction();
        try {
            // Create main offer
            $offer = PriceOfferTo::create([
                'account_id' => $request->account_id,
                'firm_id' => $request->firm_id,
                'date' => $request->date,
                'offertype' => (string)$request->price_type,
                'carton_tier' => (int) ($request->carton_tier ?? 1),
                'loose_tier' => (int) ($request->loose_tier ?? 2),
                'market_tier' => (int) ($request->market_tier ?? 7),
                'created_by' => Auth::id() ?? 1,
                'message_line_id' => $request->message_line_id,
            ]);

            $priceTypeEnum = ((string) $request->price_type === '2') ? 'retail' : 'trade';

            // Create offer items
            foreach ($request->items as $item) {
                $rawType = $item['price_type'] ?? null;
                $resolvedType = in_array($rawType, ['trade', 'retail', 'wholesale', 'special', 'trade-retail'], true)
                    ? $rawType
                    : $priceTypeEnum;

                OfferList::create([
                    'offer_id' => $offer->id,
                    'item_id' => $item['item_id'],
                    'pack_ctn' => $item['pack_ctn'] ?? 0,
                    'loos_ctn' => $item['loos_ctn'] ?? 0,
                    'price_type' => $resolvedType,
                    'mrp' => $item['mrp'] ?? null,
                    'price' => $item['price'],
                    'scheme' => $item['scheme'] ?? null,
                    'status' => $item['status'] ?? 'active',
                    'created_by' => Auth::id() ?? 1,
                ]);
            }

            DB::commit();

            return redirect()->back()->with('success', 'Offer created successfully');
        } catch (\Exception $e) {
            DB::rollBack();
            return redirect()->back()->with('error', 'Failed to create offer: ' . $e->getMessage());
        }
    }

    public function view($id)
    {
        $offer = PriceOfferTo::with(['account', 'firm', 'items.items.category', 'items.items.companyAccount', 'messageLine'])->findOrFail($id);
        return inertia('daily/offerlist/view', [
            'offer' => $offer
        ]);
    }

    public function pdf($id, Request $request)
    {
        $groupBy = $request->query('group_by', 'category');
        $offer = PriceOfferTo::with(['account', 'firm', 'items.items.category', 'items.items.companyAccount', 'messageLine'])->findOrFail($id);
        $pdf = Pdf::loadView('pdf.offerlist', compact('offer', 'groupBy'));
        return $pdf->stream('offer-list-' . $offer->id . '.pdf');
    }

    public function download($id, Request $request)
    {
        $groupBy = $request->query('group_by', 'category');
        $offer = PriceOfferTo::with(['account', 'firm', 'items.items.category', 'items.items.companyAccount', 'messageLine'])->findOrFail($id);
        $pdf = Pdf::loadView('pdf.offerlist', compact('offer', 'groupBy'));
        return $pdf->download('offer-list-' . $offer->id . '.pdf');
    }

    public function destroy($id)
    {
        DB::beginTransaction();
        try {
            $offer = PriceOfferTo::findOrFail($id);
            $offer->items()->delete();
            $offer->delete();
            DB::commit();
            return redirect()->back()->with('success', 'Offer deleted successfully');
        } catch (\Exception $e) {
            DB::rollBack();
            return redirect()->back()->with('error', 'Failed to delete offer: ' . $e->getMessage());
        }
    }

    public function toggleLive($id)
    {
        DB::transaction(function () use ($id) {
            $offer = PriceOfferTo::findOrFail($id);
            $newState = !$offer->is_live;

            if ($newState) {
                PriceOfferTo::where('offertype', $offer->offertype)
                    ->where('id', '!=', $offer->id)
                    ->where('is_live', true)
                    ->update(['is_live' => false]);
            }

            $offer->is_live = $newState;
            $offer->save();
        });

        return redirect()->back()->with('success', 'Offer status updated successfully!');
    }

    public function syncPrices($id)
    {
        $syncService = app(OfferListSyncService::class);
        $count = $syncService->syncEntireOffer($id);

        return redirect()->back()->with('success', "Successfully synchronized {$count} item price(s) with Item Master setup!");
    }

    public function updatePromo(Request $request, $id)
    {
        $offer = PriceOfferTo::findOrFail($id);

        $validated = $request->validate([
            'promo_enabled' => 'required|boolean',
            'promo_title' => 'nullable|string|max:255',
            'promo_content' => 'nullable|string|max:5000',
            'promo_image' => 'nullable|image|mimes:jpeg,png,jpg,webp,gif|max:4096',
            'remove_promo_image' => 'nullable|boolean',
            'promo_discount_percent' => 'nullable|numeric|min:0|max:100',
            'promo_expires_at' => 'nullable|date',
            'promo_deals' => 'nullable',
        ]);

        $offer->promo_enabled = (bool) $validated['promo_enabled'];
        $offer->promo_title = isset($validated['promo_title']) && trim($validated['promo_title']) !== ''
            ? trim($validated['promo_title'])
            : null;
        $offer->promo_content = isset($validated['promo_content']) && trim($validated['promo_content']) !== ''
            ? trim($validated['promo_content'])
            : null;
        $offer->promo_discount_percent = isset($validated['promo_discount_percent']) && $validated['promo_discount_percent'] !== ''
            ? round((float) $validated['promo_discount_percent'], 2)
            : null;
        $offer->promo_expires_at = !empty($validated['promo_expires_at'])
            ? \Carbon\Carbon::parse($validated['promo_expires_at'])
            : null;

        // Parse & sanitize promo_deals (JSON string from FormData or array)
        $rawDeals = $request->input('promo_deals');
        if (is_string($rawDeals)) {
            $decoded = json_decode($rawDeals, true);
            $rawDeals = is_array($decoded) ? $decoded : [];
        }
        $cleanDeals = [];
        if (is_array($rawDeals)) {
            $seenIds = [];
            foreach ($rawDeals as $deal) {
                $offerItemId = isset($deal['offer_item_id']) ? (int) $deal['offer_item_id'] : 0;
                $itemId = isset($deal['item_id']) ? (int) $deal['item_id'] : 0;
                $discPct = isset($deal['discount_percent']) ? round((float) $deal['discount_percent'], 2) : 0.0;
                if ($offerItemId > 0 && !isset($seenIds[$offerItemId])) {
                    $seenIds[$offerItemId] = true;
                    $cleanDeals[] = [
                        'offer_item_id' => $offerItemId,
                        'item_id' => $itemId,
                        'discount_percent' => max(0.0, min(100.0, $discPct)),
                    ];
                }
            }
        }
        $offer->promo_deals = !empty($cleanDeals) ? $cleanDeals : null;

        if ($request->boolean('remove_promo_image') && $offer->promo_image) {
            \Illuminate\Support\Facades\Storage::disk('public')->delete($offer->promo_image);
            $offer->promo_image = null;
        }

        if ($request->hasFile('promo_image')) {
            if ($offer->promo_image) {
                \Illuminate\Support\Facades\Storage::disk('public')->delete($offer->promo_image);
            }
            $offer->promo_image = $request->file('promo_image')->store('offer_promos', 'public');
        }

        $offer->save();

        return redirect()->back()->with('success', 'Promotional dialog updated successfully!');
    }

    /**
     * Upload one or more global hero slider banners for /live-offers.
     */
    public function storeSlider(Request $request)
    {
        $request->validate([
            'images'   => 'required|array|min:1|max:10',
            'images.*' => 'required|image|mimes:jpeg,png,jpg,webp,gif|max:5120',
            'title'    => 'nullable|string|max:150',
        ]);

        $maxOrder = (int) (OfferSlider::max('sort_order') ?? 0);
        $count = 0;

        foreach ($request->file('images', []) as $file) {
            $path = $file->store('offer_sliders', 'public');
            $maxOrder++;
            OfferSlider::create([
                'title'      => $request->filled('title') ? trim((string) $request->input('title')) : null,
                'image_path' => $path,
                'sort_order' => $maxOrder,
                'is_active'  => true,
                'created_by' => Auth::id(),
            ]);
            $count++;
        }

        return redirect()->back()->with(
            'success',
            $count === 1 ? 'Slider banner uploaded successfully.' : "{$count} slider banners uploaded successfully."
        );
    }

    /**
     * Toggle active/inactive visibility for a slider banner.
     */
    public function toggleSlider($id)
    {
        $slider = OfferSlider::findOrFail($id);
        $slider->is_active = !$slider->is_active;
        $slider->save();

        return redirect()->back()->with(
            'success',
            $slider->is_active ? 'Slider banner activated.' : 'Slider banner hidden.'
        );
    }

    /**
     * Reorder slider banners.
     */
    public function reorderSliders(Request $request)
    {
        $validated = $request->validate([
            'ids'   => 'required|array|min:1',
            'ids.*' => 'required|integer|exists:offer_sliders,id',
        ]);

        DB::transaction(function () use ($validated) {
            foreach ($validated['ids'] as $index => $sliderId) {
                OfferSlider::where('id', $sliderId)->update(['sort_order' => $index + 1]);
            }
        });

        return redirect()->back()->with('success', 'Slider order updated.');
    }

    /**
     * Delete a slider banner and remove its stored image.
     */
    public function destroySlider($id)
    {
        $slider = OfferSlider::findOrFail($id);
        if ($slider->image_path) {
            \Illuminate\Support\Facades\Storage::disk('public')->delete($slider->image_path);
        }
        $slider->delete();

        return redirect()->back()->with('success', 'Slider banner deleted.');
    }
}
