<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;
use App\Models\CustomerUser;
use App\Models\Account;
use App\Models\AccountType;
use App\Models\Saleman;
use App\Models\PriceOfferTo;
use App\Services\CustomerAccessProvisioningService;
use App\Services\PhoneNormalizer;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Auth;
use Illuminate\Routing\Controllers\HasMiddleware;
use Illuminate\Routing\Controllers\Middleware;

class CustomerApprovalAdminController extends Controller implements HasMiddleware
{
    public static function middleware(): array
    {
        return [
            new Middleware('permission:view pending customers|view accounts|view customer approvals', only: ['index', 'searchAccounts', 'searchErpCustomers']),
            new Middleware('permission:approve customers|approve customer accounts', only: ['approve', 'provisionErp', 'provisionErpBulk', 'toggleAccess', 'resetPassword']),
            new Middleware('permission:reject customers|reject customer accounts', only: ['reject']),
            new Middleware('permission:link customer accounts', only: ['linkAccount', 'createAndLinkErpAccount', 'mergeAccounts']),
        ];
    }

    /**
     * Display list of customer users with approval statuses, ERP linkage, and online access control.
     */
    public function index(Request $request)
    {
        $statusTab = strtolower($request->input('tab', 'pending'));
        $search = trim($request->input('search', ''));
        $origin = strtolower($request->input('origin', 'all'));
        $access = strtolower($request->input('access', 'all'));

        $query = CustomerUser::with(['account:id,title,code,mobile,address1,city_id', 'account.city:id,name', 'approver:id,name'])
            ->withCount('orders');

        // Tab Filter
        if ($statusTab && $statusTab !== 'all') {
            $query->where('approval_status', $statusTab);
        }

        // Origin Filter
        if ($origin && $origin !== 'all') {
            $query->where('registered_via', $origin);
        }

        // Access Filter
        if ($access === 'active') {
            $query->where('is_active', true);
        } elseif ($access === 'disabled') {
            $query->where('is_active', false);
        }

        // Text Search
        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'LIKE', "%{$search}%")
                  ->orWhere('username', 'LIKE', "%{$search}%")
                  ->orWhere('mobile', 'LIKE', "%{$search}%")
                  ->orWhere('business_name', 'LIKE', "%{$search}%")
                  ->orWhereHas('account', function ($accQ) use ($search) {
                      $accQ->where('code', 'LIKE', "%{$search}%")
                           ->orWhere('title', 'LIKE', "%{$search}%");
                  });
            });
        }

        // Sort: Pending first, newest first
        $query->orderByRaw("
            CASE approval_status
                WHEN 'pending' THEN 1
                WHEN 'approved' THEN 2
                WHEN 'rejected' THEN 3
                ELSE 4
            END ASC
        ")->orderBy('created_at', 'desc');

        $customers = $query->paginate(20)->withQueryString();

        // Build normalized phone duplicate map across all customer_users
        $allPortalPhones = CustomerUser::with(['account:id,title,code'])
            ->withCount('orders')
            ->whereNotNull('mobile')
            ->where('mobile', '!=', '')
            ->get(['id', 'name', 'business_name', 'username', 'mobile', 'account_id', 'registered_via', 'approval_status', 'is_active']);

        $phoneBuckets = [];
        foreach ($allPortalPhones as $u) {
            $norm = PhoneNormalizer::normalizeLocal($u->mobile);
            if ($norm && strlen($norm) >= 10) {
                $phoneBuckets[$norm][] = $u;
            }
        }

        $customers->getCollection()->each(function ($customer) use ($phoneBuckets) {
            if ($customer->relationLoaded('account') && $customer->account) {
                $customer->account->setHidden(['current_balance', 'guest_link', 'image_url']);
            }
            $norm = PhoneNormalizer::normalizeLocal($customer->mobile);
            $matches = [];
            if ($norm && isset($phoneBuckets[$norm]) && count($phoneBuckets[$norm]) > 1) {
                foreach ($phoneBuckets[$norm] as $other) {
                    if ($other->id !== $customer->id) {
                        $matches[] = [
                            'id'              => $other->id,
                            'name'            => $other->name,
                            'business_name'   => $other->business_name,
                            'username'        => $other->username,
                            'mobile'          => $other->mobile,
                            'account_id'      => $other->account_id,
                            'account_title'   => $other->account?->title,
                            'account_code'    => $other->account?->code,
                            'registered_via'  => $other->registered_via,
                            'approval_status' => $other->approval_status,
                            'orders_count'    => (int) ($other->orders_count ?? 0),
                        ];
                    }
                }
            }
            $customer->setAttribute('duplicate_matches', $matches);
        });

        // Single aggregated query for all status & filter counts (eliminates 6 separate COUNT queries)
        $statsRow = CustomerUser::selectRaw("
            COUNT(*) as total_all,
            SUM(CASE WHEN approval_status = 'pending' THEN 1 ELSE 0 END) as total_pending,
            SUM(CASE WHEN approval_status = 'approved' THEN 1 ELSE 0 END) as total_approved,
            SUM(CASE WHEN approval_status = 'rejected' THEN 1 ELSE 0 END) as total_rejected,
            SUM(CASE WHEN registered_via = 'erp_linked' THEN 1 ELSE 0 END) as total_erp_linked,
            SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) as total_disabled
        ")->first();

        $counts = [
            'all'        => (int) ($statsRow->total_all ?? 0),
            'pending'    => (int) ($statsRow->total_pending ?? 0),
            'approved'   => (int) ($statsRow->total_approved ?? 0),
            'rejected'   => (int) ($statsRow->total_rejected ?? 0),
            'erp_linked' => (int) ($statsRow->total_erp_linked ?? 0),
            'disabled'   => (int) ($statsRow->total_disabled ?? 0),
        ];

        $salemans = Saleman::orderBy('name')->get(['id', 'name', 'shortname', 'defult']);
        $onlineSaleman = $salemans->first(fn ($s) => strtolower(trim((string) $s->name)) === 'online')
            ?: $salemans->first(fn ($s) => str_contains(strtolower((string) $s->name), 'online'))
            ?: $salemans->first(fn ($s) => (bool) $s->defult)
            ?: $salemans->first();

        $liveOffer = PriceOfferTo::where('is_live', true)
            ->orderByRaw("CASE WHEN offertype = '1' THEN 0 ELSE 1 END")
            ->orderByDesc('id')
            ->first(['id', 'offertype', 'carton_tier', 'loose_tier', 'market_tier']);

        $defaultItemCategory = (int) ($liveOffer?->carton_tier ?: $liveOffer?->loose_tier ?: 3);
        if ($defaultItemCategory < 1 || $defaultItemCategory > 7) {
            $defaultItemCategory = 3;
        }

        return Inertia::render('setup/customer_approvals/index', [
            'customers'           => $customers,
            'filters'             => [
                'tab'    => $statusTab,
                'search' => $search,
                'origin' => $origin,
                'access' => $access,
            ],
            'counts'              => $counts,
            'salemans'            => $salemans,
            'defaultSalemanId'    => $onlineSaleman?->id,
            'defaultItemCategory' => $defaultItemCategory,
            'liveOfferTiers'      => $liveOffer ? [
                'offer_id'    => $liveOffer->id,
                'carton_tier' => $liveOffer->carton_tier,
                'loose_tier'  => $liveOffer->loose_tier,
                'market_tier' => $liveOffer->market_tier,
            ] : null,
        ]);
    }

    /**
     * Search Existing ERP Customers (Accounts table where type = 3).
     * Used by the "Add Existing ERP Customers" modal.
     */
    public function searchErpCustomers(Request $request)
    {
        $term = trim($request->input('query', ''));
        $cityId = $request->input('city_id');
        $mobileStatus = $request->input('mobile_status', 'all');
        $includeOnline = $request->boolean('include_online', false);
        $customerTypeId = AccountType::where('name', 'Customers')->value('id') ?? 3;

        $query = Account::where('type', $customerTypeId)
            ->active()
            ->with(['city:id,name', 'customerUser:id,account_id,username,mobile,is_active,approval_status']);

        if (!$includeOnline) {
            $query->whereDoesntHave('customerUser');
        }

        if ($cityId && $cityId !== 'all') {
            $query->where('city_id', $cityId);
        }

        if ($mobileStatus === 'with_mobile') {
            $query->whereNotNull('mobile')->where('mobile', '!=', '');
        } elseif ($mobileStatus === 'no_mobile') {
            $query->where(function ($q) {
                $q->whereNull('mobile')->orWhere('mobile', '=', '');
            });
        }

        if ($term !== '') {
            $query->where(function ($q) use ($term) {
                $q->where('title', 'LIKE', "%{$term}%")
                  ->orWhere('code', 'LIKE', "%{$term}%")
                  ->orWhere('mobile', 'LIKE', "%{$term}%");
            });
        }

        $accounts = $query
            ->select('id', 'code', 'title', 'mobile', 'address1', 'city_id', 'type', 'status')
            ->orderBy('title')
            ->paginate(25);

        $accounts->getCollection()->each(function ($acc) {
            $acc->setHidden(['current_balance', 'guest_link', 'image_url']);
        });

        return response()->json($accounts);
    }

    /**
     * Provision online access for a single ERP customer.
     */
    public function provisionErp(Request $request, $id)
    {
        $account = Account::findOrFail($id);
        $overrideMobile = $request->input('mobile');

        $result = CustomerAccessProvisioningService::provisionSingle($account, $overrideMobile, Auth::id());

        if (!$result['success']) {
            return response()->json(['success' => false, 'error' => $result['error']], 422);
        }

        return response()->json($result);
    }

    /**
     * Bulk Provision online access for multiple ERP customers.
     */
    public function provisionErpBulk(Request $request)
    {
        @set_time_limit(120);

        $request->validate([
            'account_ids'    => 'required|array|min:1',
            'account_ids.*'  => 'exists:accounts,id',
            'custom_mobiles' => 'nullable|array',
        ]);

        $accountIds = $request->input('account_ids', []);
        $customMobiles = $request->input('custom_mobiles', []);
        $result = CustomerAccessProvisioningService::provisionBulk($accountIds, Auth::id(), $customMobiles);

        return response()->json($result);
    }

    /**
     * Toggle Customer Portal Access (Enable / Disable).
     */
    public function toggleAccess(Request $request, $id)
    {
        $customer = CustomerUser::findOrFail($id);
        $enable = $request->boolean('enable', true);

        CustomerAccessProvisioningService::toggleAccess($customer, $enable);

        $statusText = $enable ? 'enabled' : 'disabled';
        return redirect()->back()->with('success', "Online portal access for '{$customer->name}' has been {$statusText}.");
    }

    /**
     * Admin-Initiated Temporary Password Reset with WhatsApp link generation.
     */
    public function resetPassword(Request $request, $id)
    {
        $customer = CustomerUser::findOrFail($id);

        $result = CustomerAccessProvisioningService::resetPassword($customer);

        return response()->json($result);
    }

    /**
     * Legacy Search ERP Accounts (for manual linking modal).
     */
    public function searchAccounts(Request $request)
    {
        $term = trim($request->input('query', ''));
        if (strlen($term) < 1) {
            return response()->json([]);
        }

        $customerTypeId = AccountType::where('name', 'Customers')->value('id') ?? 3;

        $accounts = Account::where('type', $customerTypeId)
            ->where(function ($q) use ($term) {
                $q->where('title', 'LIKE', "%{$term}%")
                  ->orWhere('code', 'LIKE', "%{$term}%")
                  ->orWhere('mobile', 'LIKE', "%{$term}%");
            })
            ->select('id', 'code', 'title', 'mobile', 'address1')
            ->limit(15)
            ->get();

        $linkedMap = CustomerUser::withCount('orders')
            ->whereIn('account_id', $accounts->pluck('id'))
            ->get(['id', 'account_id', 'name', 'business_name', 'username', 'mobile', 'registered_via', 'approval_status'])
            ->keyBy('account_id');

        $accounts->each(function ($acc) use ($linkedMap) {
            $acc->setHidden(['current_balance', 'guest_link', 'image_url']);
            $linked = $linkedMap->get($acc->id);
            $acc->setAttribute('is_linked', $linked !== null);
            $acc->setAttribute('linked_customer_id', $linked?->id);
            $acc->setAttribute('linked_customer_name', $linked?->name);
            $acc->setAttribute('linked_customer_business_name', $linked?->business_name);
            $acc->setAttribute('linked_customer_username', $linked?->username);
            $acc->setAttribute('linked_customer_mobile', $linked?->mobile);
            $acc->setAttribute('linked_customer_registered_via', $linked?->registered_via);
            $acc->setAttribute('linked_customer_orders_count', (int) ($linked?->orders_count ?? 0));
        });

        return response()->json($accounts);
    }

    /**
     * Approve customer account.
     */
    public function approve(Request $request, $id)
    {
        $customer = CustomerUser::findOrFail($id);

        if ($request->filled('account_id')) {
            $alreadyLinked = CustomerUser::where('account_id', $request->account_id)
                ->where('id', '!=', $customer->id)
                ->first();

            if ($alreadyLinked) {
                return redirect()->back()->with(
                    'error',
                    "This ERP Account is already linked to portal user '{$alreadyLinked->name}' (@{$alreadyLinked->username})."
                );
            }

            $customer->account_id = $request->account_id;
        }

        $customer->approval_status = 'approved';
        $customer->approved_by = Auth::id();
        $customer->approved_at = now();
        $customer->rejection_reason = null;
        $customer->save();

        return redirect()->back()->with('success', "Customer '{$customer->name}' has been successfully approved.");
    }

    /**
     * Reject customer account with mandatory reason.
     */
    public function reject(Request $request, $id)
    {
        $request->validate([
            'rejection_reason' => 'required|string|min:3|max:500',
        ]);

        $customer = CustomerUser::findOrFail($id);
        $customer->approval_status = 'rejected';
        $customer->rejection_reason = trim($request->rejection_reason);
        $customer->save();

        return redirect()->back()->with('success', "Customer '{$customer->name}' has been rejected.");
    }

    /**
     * Link existing ERP Account to customer user.
     */
    public function linkAccount(Request $request, $id)
    {
        $request->validate([
            'account_id' => 'required|exists:accounts,id',
        ]);

        $customer = CustomerUser::findOrFail($id);

        $alreadyLinked = CustomerUser::where('account_id', $request->account_id)
            ->where('id', '!=', $customer->id)
            ->first();

        if ($alreadyLinked) {
            return redirect()->back()->with(
                'error',
                "This ERP Account is already linked to portal user '{$alreadyLinked->name}' (@{$alreadyLinked->username}). Each ERP account can only be linked to one online portal user."
            );
        }

        $customer->account_id = $request->account_id;
        $customer->save();

        return redirect()->back()->with('success', "ERP Account linked successfully to '{$customer->name}'.");
    }

    /**
     * Create a new Customer Account in Chart of Accounts, link it, and auto-approve the online customer.
     */
    public function createAndLinkErpAccount(Request $request, $id)
    {
        $customer = CustomerUser::findOrFail($id);

        if ($customer->account_id) {
            return redirect()->back()->with('error', "Customer '{$customer->name}' already has a linked ERP Account (#{$customer->account_id}).");
        }

        // Normalize title to uppercase single-spaced format (matching /account/create)
        $rawTitle = $request->input('title');
        if (empty(trim((string) $rawTitle))) {
            $rawTitle = $customer->business_name ? "{$customer->name} ({$customer->business_name})" : $customer->name;
        }
        $normalizedTitle = strtoupper(preg_replace('/\s+/', ' ', trim((string) $rawTitle)));
        $request->merge(['title' => $normalizedTitle]);

        $validated = $request->validate([
            'title'         => 'required|string|max:255|unique:accounts,title',
            'saleman_id'    => 'required|integer|exists:salemen,id',
            'item_category' => 'required|integer|min:1|max:7',
            'sale'          => 'nullable|boolean',
            'cashbank'      => 'nullable|boolean',
            'purchase'      => 'nullable|boolean',
        ], [
            'title.unique' => 'Account name already exists in ERP Chart of Accounts.',
        ]);

        $sale = $request->boolean('sale');
        $cashbank = $request->boolean('cashbank');
        $purchase = $request->boolean('purchase');

        if (!$sale && !$cashbank && !$purchase) {
            return redirect()->back()->withErrors([
                'sale' => 'Please select at least one Account Permission (Sale, Cash/Bank, or Purchase).',
            ]);
        }

        return DB::transaction(function () use ($customer, $validated, $sale, $cashbank, $purchase) {
            $customerTypeId = AccountType::where('name', 'Customers')->value('id') ?? 3;

            // Generate next sequential 6-digit code for Customers safely
            $maxNumericCode = (int) (Account::where('type', $customerTypeId)
                ->selectRaw('MAX(CAST(code AS UNSIGNED)) as max_code')
                ->value('max_code') ?? 0);
            $nextNumber = $maxNumericCode + 1;
            $code = str_pad((string) $nextNumber, 6, '0', STR_PAD_LEFT);
            while (Account::where('code', $code)->exists()) {
                $nextNumber++;
                $code = str_pad((string) $nextNumber, 6, '0', STR_PAD_LEFT);
            }

            $erpAccount = Account::create([
                'code'                 => $code,
                'title'                => $validated['title'],
                'type'                 => $customerTypeId,
                'purchase'             => $purchase,
                'cashbank'             => $cashbank,
                'sale'                 => $sale,
                'saleman_id'           => (int) $validated['saleman_id'],
                'item_category'        => (int) $validated['item_category'],
                'credit_limit'         => 99999999,
                'aging_days'           => 0,
                'opening_balance'      => 0,
                'opening_balance_type' => 'DR',
                'opening_date'         => now()->toDateString(),
                'mobile'               => $customer->mobile,
                'email'                => $customer->email,
                'address1'             => $customer->address,
                'status'               => true,
            ]);

            // Link ERP account & Auto-Approve online portal customer
            $customer->account_id = $erpAccount->id;
            $customer->approval_status = 'approved';
            $customer->is_active = true;
            $customer->approved_by = Auth::id();
            $customer->approved_at = $customer->approved_at ?: now();
            $customer->rejection_reason = null;
            $customer->save();

            // Backfill any unlinked online orders belonging to this customer
            DB::table('online_orders')
                ->where('customer_user_id', $customer->id)
                ->whereNull('account_id')
                ->update(['account_id' => $erpAccount->id]);

            return redirect()->back()->with(
                'success',
                "ERP Customer '{$erpAccount->title}' [{$erpAccount->code}] created, linked & approved successfully."
            );
        });
    }

    /**
     * Safely merge two duplicate CustomerUser portal accounts into a single account.
     * Reassigns all online_orders, notification_deliveries, and polymorphic notifications
     * atomically inside a transaction so zero records are ever lost.
     */
    public function mergeAccounts(Request $request)
    {
        $validated = $request->validate([
            'primary_id'   => 'required|integer|exists:customer_users,id',
            'secondary_id' => 'required|integer|exists:customer_users,id|different:primary_id',
        ]);

        return DB::transaction(function () use ($validated) {
            $primary = CustomerUser::lockForUpdate()->findOrFail($validated['primary_id']);
            $secondary = CustomerUser::lockForUpdate()->findOrFail($validated['secondary_id']);

            // Safety guard: never merge two accounts linked to two DIFFERENT ERP ledger accounts
            if ($primary->account_id && $secondary->account_id && (int) $primary->account_id !== (int) $secondary->account_id) {
                return redirect()->back()->with(
                    'error',
                    "Cannot merge: both accounts are linked to different ERP Accounts (#{$primary->account_id} and #{$secondary->account_id})."
                );
            }

            $survivingAccountId = $primary->account_id ?: $secondary->account_id;

            // 1. Reassign all Online Orders (prevents ON DELETE CASCADE loss)
            $movedOrders = DB::table('online_orders')
                ->where('customer_user_id', $secondary->id)
                ->update([
                    'customer_user_id' => $primary->id,
                    'updated_at'       => now(),
                ]);

            if ($survivingAccountId) {
                DB::table('online_orders')
                    ->where('customer_user_id', $primary->id)
                    ->whereNull('account_id')
                    ->update(['account_id' => $survivingAccountId]);
            }

            // 2. Reassign Notification Deliveries
            DB::table('notification_deliveries')
                ->where('customer_user_id', $secondary->id)
                ->update(['customer_user_id' => $primary->id]);

            // 3. Reassign Polymorphic Notifications
            DB::table('notifications')
                ->where('notifiable_type', CustomerUser::class)
                ->where('notifiable_id', $secondary->id)
                ->update(['notifiable_id' => $primary->id]);

            // 4. Preserve profile details & release unique account_id before deleting secondary
            if (empty($primary->business_name) && !empty($secondary->business_name)) {
                $primary->business_name = $secondary->business_name;
            }
            if (empty($primary->address) && !empty($secondary->address)) {
                $primary->address = $secondary->address;
            }
            if (empty($primary->email) && !empty($secondary->email)) {
                $primary->email = $secondary->email;
            }
            if (empty($primary->mobile) && !empty($secondary->mobile)) {
                $primary->mobile = $secondary->mobile;
            }
            if ($primary->approval_status !== 'approved' && $secondary->approval_status === 'approved') {
                $primary->approval_status = 'approved';
                $primary->approved_by = $secondary->approved_by ?: Auth::id();
                $primary->approved_at = $secondary->approved_at ?: now();
                $primary->is_active = true;
            }

            $secondaryUsername = $secondary->username;
            $secondaryName = $secondary->name;

            if ($secondary->account_id && !$primary->account_id) {
                $secondary->account_id = null;
                $secondary->save();
            }

            $secondary->delete();

            if ($survivingAccountId && !$primary->account_id) {
                $primary->account_id = $survivingAccountId;
            }
            $primary->save();

            $ordersNote = $movedOrders > 0 ? " ({$movedOrders} online order" . ($movedOrders === 1 ? '' : 's') . " transferred)" : '';

            return redirect()->back()->with(
                'success',
                "Merged '@{$secondaryUsername}' ({$secondaryName}) into '@{$primary->username}' successfully{$ordersNote}."
            );
        });
    }
}
