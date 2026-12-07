<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Traits\Auditable;
use Illuminate\Support\Facades\DB;

class Account extends Model
{
    use Auditable;

    public $memoizedCurrentBalance = null;

    protected $fillable = [
        'code',
        'title',
        'image',
        'type',
        'purchase',
        'cashbank',
        'sale',
        'opening_balance',
        'opening_balance_type',
        'address1',
        'address2',
        'telephone1',
        'telephone2',
        'fax',
        'mobile',
        'gst',
        'ntn',
        'remarks',
        'regards',
        'opening_date',
        'fbr_date',
        'country_id',
        'province_id',
        'city_id',
        'area_id',
        'subarea_id',
        'saleman_id',
        'booker_id',
        'credit_limit',
        'aging_days',
        'note_head',
        'item_category',
        'category',
        'ats_percentage',
        'ats_type',
        'cnic',
        'status',
        'account_category_id',
        'guest_token',
    ];

    protected $appends = ['guest_link', 'image_url'];

    protected $casts = [
        'purchase'             => 'boolean',
        'cashbank'             => 'boolean',
        'sale'                 => 'boolean',
        'status'               => 'boolean',
        'opening_balance'      => 'decimal:2',
        'opening_balance_type' => 'string',
        'credit_limit'         => 'decimal:2',
    ];

    /**
     * Return the algebraically signed opening balance for use in ledger formulas.
     *
     * Convention used across ALL balance calculations:
     *   - Positive value  → increases the account's natural balance
     *   - Negative value  → decreases the account's natural balance
     *
     * DR-normal accounts (Customers, Cash, Bank, Expense, Drawings …):
     *   DR opening_balance_type → +OB   (money owed to us / asset)
     *   CR opening_balance_type → -OB   (advance received / liability)
     *
     * CR-normal accounts (Suppliers, Capital, Reserve, Amanat …):
     *   CR opening_balance_type → +OB   (money owed by us)
     *   DR opening_balance_type → -OB   (advance paid / debit balance)
     */
    public function getSignedOpeningBalance(): float
    {
        $raw  = (float) ($this->opening_balance ?? 0);
        $type = strtoupper($this->opening_balance_type ?? 'DR');

        // CR-normal accounts: Supplier, Capital, Reserve, Amanat Payable
        // NOTE: $this->purchase is an OPERATIONAL flag (controls form access), not an accounting classification.
        // CR-normality must be determined by account type ONLY.
        $accountTypeName = strtolower($this->accountType->name ?? '');
        $isCrNormal = in_array((int)$this->type, [6, 9, 16, 17, 18]) // Supplier, Capital, Other Income, Reserve, Amanat type IDs
            || in_array($accountTypeName, ['supplier', 'capital', 'other income', 'amanat payable', 'reserve'])
            || (bool)($this->purchase ?? false);

        if ($isCrNormal) {
            // Positive stored value + CR type = normal supplier/capital balance (+)
            // Positive stored value + DR type = advance paid / debit balance (-)
            return $type === 'CR' ? $raw : -$raw;
        }

        // DR-normal accounts (customers, cash, bank, expense, drawings, other)
        // Positive stored value + DR type = normal receivable / asset (+)
        // Positive stored value + CR type = advance received / credit balance (-)
        return $type === 'DR' ? $raw : -$raw;
    }

    public function scopeActive($query)
    {
        return $query->where(function ($q) {
            $q->where('status', true)
              ->orWhere('status', 1)
              ->orWhereNull('status');
        });
    }

    public function scopeEligibleForSale($query)
    {
        return \App\Services\AccountEligibilityService::forSale($query);
    }

    public function scopeEligibleForPurchase($query)
    {
        return \App\Services\AccountEligibilityService::forPurchase($query);
    }

    public function scopeEligibleForCashBank($query)
    {
        return \App\Services\AccountEligibilityService::forCashBank($query);
    }

    public function isEligibleForSale(): bool
    {
        return \App\Services\AccountEligibilityService::isEligibleForSale($this);
    }

    public function isEligibleForPurchase(): bool
    {
        return \App\Services\AccountEligibilityService::isEligibleForPurchase($this);
    }

    public function isEligibleForCashBank(): bool
    {
        return \App\Services\AccountEligibilityService::isEligibleForCashBank($this);
    }

    public function accountCategory()
    {
        return $this->belongsTo(AccountCategory::class, 'category');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }
    public function accountType()
    {
        return $this->belongsTo(AccountType::class, 'type', 'id');
    }

    public function city()
    {
        return $this->belongsTo(City::class);
    }

    public function area()
    {
        return $this->belongsTo(Areas::class, 'area_id');
    }

    public function subarea()
    {
        return $this->belongsTo(Subarea::class);
    }

    public function saleman()
    {
        return $this->belongsTo(Saleman::class);
    }

    public function booker()
    {
        return $this->belongsTo(Booker::class);
    }

    public function country()
    {
        return $this->belongsTo(Country::class);
    }

    public function province()
    {
        return $this->belongsTo(Province::class);
    }

    public function sales()
    {
        return $this->hasMany(Sales::class, 'customer_id');
    }

    public function salesReturns()
    {
        return $this->hasMany(SalesReturn::class, 'customer_id');
    }

    public function purchases()
    {
        return $this->hasMany(Purchase::class, 'supplier_id');
    }

    public function purchaseReturns()
    {
        return $this->hasMany(PurchaseReturn::class, 'supplier_id');
    }

    public function partyPayments()
    {
        return $this->hasMany(Payment::class, 'account_id');
    }

    public function financialPayments()
    {
        return $this->hasMany(Payment::class, 'payment_account_id');
    }

    public function customerUser()
    {
        return $this->hasOne(CustomerUser::class, 'account_id');
    }

    public function getCurrentBalanceAttribute()
    {
        if (array_key_exists('current_balance', $this->attributes) && $this->attributes['current_balance'] !== null) {
            return (float)$this->attributes['current_balance'];
        }

        if (isset($this->memoizedCurrentBalance)) {
            return $this->memoizedCurrentBalance;
        }

        // If a lightweight partial projection was selected (e.g. id, title for display/relation)
        // and core ledger attributes were omitted, do not trigger multi-query ledger calculations.
        if (!array_key_exists('type', $this->attributes) && !array_key_exists('opening_balance', $this->attributes)) {
            return 0.0;
        }

        $type = strtolower($this->accountType->name ?? '');

        // Ensure purchase and sale flags are checked even if partial SQL select was used
        if (!array_key_exists('purchase', $this->attributes) || !array_key_exists('sale', $this->attributes)) {
            $flags = \Illuminate\Support\Facades\DB::table('accounts')->where('id', $this->id)->select('purchase', 'sale')->first();
            $hasPurchase = (bool)($flags?->purchase ?? 0);
            $hasSale = (bool)($flags?->sale ?? 0);
        } else {
            $hasPurchase = (bool)$this->purchase;
            $hasSale = (bool)$this->sale;
        }

        $isMultiRole = ($hasPurchase && $hasSale);

        if ($isMultiRole) {
            $net = \App\Services\PaymentAccountingService::getPartyNetBalance($this);
            $balance = $type === 'supplier' ? ($net['total_cr'] - $net['total_dr']) : ($net['total_dr'] - $net['total_cr']);
        } elseif ($type === 'customers') {
            $balance = \App\Services\PaymentAccountingService::getCustomerCurrentBalance($this);
        } elseif ($type === 'supplier') {
            $balance = \App\Services\PaymentAccountingService::getSupplierCurrentBalance($this);
        } elseif ($type === 'cheque in hand') {
            $baseQuery = $this->financialPayments()
                ->where(function($q) {
                    $q->whereIn('cheque_status', ['In Hand'])->orWhereNull('cheque_status');
                });

            $totalIn = (clone $baseQuery)->where('type', 'RECEIPT')->sum('amount');
            $totalOut = (clone $baseQuery)->where('type', 'PAYMENT')->sum('amount');

            $balance = $this->getSignedOpeningBalance() + $totalIn - $totalOut;
        } elseif (in_array($type, ['bank', 'cash'])) {
            $baseQuery = $this->financialPayments()
                ->where(function($q) {
                    $q->whereNotIn('cheque_status', ['Canceled', 'Returned', 'Refund'])->orWhereNull('cheque_status');
                });

            $totalIn = (clone $baseQuery)->where('type', 'RECEIPT')
                ->where(function($q) {
                    $q->whereNotIn('payment_method', ['Cheque', 'Online'])
                      ->orWhereIn('cheque_status', ['Clear', 'Cleared', 'In Hand', 'Distributed', 'Deposit', 'Withdrawal']);
                })->sum('amount');

            $totalOut = (clone $baseQuery)->where('type', 'PAYMENT')
                ->where(function($q) {
                    $q->whereNotIn('payment_method', ['Cheque', 'Online'])
                      ->orWhereIn('cheque_status', ['Clear', 'Cleared', 'In Hand', 'Distributed', 'Deposit', 'Withdrawal']);
                })->sum('amount');

            $partyQuery = $this->partyPayments()
                ->where(function($q) {
                    $q->whereNotIn('cheque_status', ['Canceled', 'Returned', 'Refund'])->orWhereNull('cheque_status');
                });

            $partyIn = (clone $partyQuery)->where('type', 'PAYMENT')->sum('amount');

            $partyOut = (clone $partyQuery)->where('type', 'RECEIPT')->sum('amount');
            
            $balance = $this->getSignedOpeningBalance() + $totalIn - $totalOut + $partyIn - $partyOut;
        } elseif (in_array($type, ['expense', 'other'])) {
            $totalPayments = $this->partyPayments()->where('type', 'PAYMENT')
                ->where(function($q) {
                    $q->whereNotIn('cheque_status', ['Canceled', 'Returned'])->orWhereNull('cheque_status');
                })->sum(DB::raw('amount + discount'));
            
            $totalReceipts = $this->partyPayments()->where('type', 'RECEIPT')
                ->where(function($q) {
                    $q->whereNotIn('cheque_status', ['Canceled', 'Returned'])->orWhereNull('cheque_status');
                })->sum(DB::raw('amount + discount'));

            $balance = $this->getSignedOpeningBalance() + $totalPayments - $totalReceipts;
        } elseif (in_array($type, ['capital', 'other income', 'amanat payable', 'reserve']) || in_array($this->type, [9, 16, 17, 18])) {
            $totalReceipts = $this->partyPayments()->where('type', 'RECEIPT')
                ->where(function($q) {
                    $q->whereNotIn('cheque_status', ['Canceled', 'Returned'])->orWhereNull('cheque_status');
                })->sum(DB::raw('amount + discount'));

            $totalPayments = $this->partyPayments()->where('type', 'PAYMENT')
                ->where(function($q) {
                    $q->whereNotIn('cheque_status', ['Canceled', 'Returned'])->orWhereNull('cheque_status');
                })->sum(DB::raw('amount + discount'));

            $balance = $this->getSignedOpeningBalance() + $totalReceipts - $totalPayments;
        } elseif ($type === 'drawings' || $this->type == 8) {
            $totalPayments = $this->partyPayments()->where('type', 'PAYMENT')
                ->where(function($q) {
                    $q->whereNotIn('cheque_status', ['Canceled', 'Returned'])->orWhereNull('cheque_status');
                })->sum(DB::raw('amount + discount'));

            $totalReceipts = $this->partyPayments()->where('type', 'RECEIPT')
                ->where(function($q) {
                    $q->whereNotIn('cheque_status', ['Canceled', 'Returned'])->orWhereNull('cheque_status');
                })->sum(DB::raw('amount + discount'));

            $balance = $this->getSignedOpeningBalance() + $totalPayments - $totalReceipts;
        } else {
            $balance = $this->getSignedOpeningBalance();
        }
        
        return $this->memoizedCurrentBalance = $balance;
    }

    public function assignedCompanies()
    {
        return $this->belongsToMany(Account::class, 'supplier_companies', 'supplier_id', 'company_id')->withTimestamps();
    }

    public function assignedSuppliers()
    {
        return $this->belongsToMany(Account::class, 'supplier_companies', 'company_id', 'supplier_id')->withTimestamps();
    }

    public function items()
    {
        return $this->hasMany(Items::class, 'company');
    }

    public function getGuestLinkAttribute()
    {
        if (!$this->guest_token) {
            return null;
        }
        return url("/g/{$this->guest_token}");
    }
    public function getImageUrlAttribute()
    {
        return $this->image ? asset('storage/' . $this->image) : null;
    }
}
