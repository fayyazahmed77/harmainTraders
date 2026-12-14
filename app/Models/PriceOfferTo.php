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
    ];

    protected $casts = [
        'is_live' => 'boolean',
        'carton_tier' => 'integer',
        'loose_tier' => 'integer',
        'market_tier' => 'integer',
    ];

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
