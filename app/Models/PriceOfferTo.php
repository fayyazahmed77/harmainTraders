<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PriceOfferTo extends Model
{
    protected $table = "price_offer_to";

    protected $fillable = [
        "account_id",
        "firm_id",
        "date",
        "offertype",
        "carton_tier",
        "loose_tier",
        "market_tier",
        "created_by",
        "message_line_id",
        "is_live",
        "promo_enabled",
        "promo_title",
        "promo_content",
        "promo_image",
        "promo_discount_percent",
        "promo_expires_at",
        "promo_deals",
    ];

    protected $casts = [
        'is_live' => 'boolean',
        'promo_enabled' => 'boolean',
        'promo_discount_percent' => 'float',
        'promo_expires_at' => 'datetime',
        'promo_deals' => 'array',
        'carton_tier' => 'integer',
        'loose_tier' => 'integer',
        'market_tier' => 'integer',
    ];

    protected $appends = ['promo_image_url'];

    public function getPromoImageUrlAttribute(): ?string
    {
        if (empty($this->promo_image)) {
            return null;
        }
        if (str_starts_with($this->promo_image, 'http://') || str_starts_with($this->promo_image, 'https://')) {
            return $this->promo_image;
        }
        return '/storage/' . ltrim($this->promo_image, '/');
    }

    public function messageLine()
    {
        return $this->belongsTo(MessageLine::class);
    }

    public function firm()
    {
        return $this->belongsTo(Firm::class);
    }

    public function account()
    {
        return $this->belongsTo(Account::class);
    }

    public function items()
    {
        return $this->hasMany(OfferList::class, 'offer_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
