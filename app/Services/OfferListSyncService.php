<?php

namespace App\Services;

use App\Models\Items;
use App\Models\OfferList;
use App\Models\PriceOfferTo;
use Illuminate\Support\Facades\Log;

class OfferListSyncService
{
    /**
     * Round calculated tier price using the half-rupee ceiling rule:
     * - .00 -> exact whole number
     * - .01 to .49 -> .50
     * - .50 to .99 -> next whole number (+1)
     */
    public static function roundHalfUp(float $price): float
    {
        if (!is_finite($price) || $price <= 0) {
            return 0.0;
        }
        $cents = (int) round($price * 100);
        $whole = intdiv($cents, 100);
        $frac = $cents % 100;

        if ($frac === 0) {
            return (float) $whole;
        }
        if ($frac <= 49) {
            return $whole + 0.5;
        }
        return (float) ($whole + 1);
    }

    /**
     * Single source of truth for calculating an item's Offer List tier price.
     * - Tier 1 (base Trade Price): returns exact 2dp trade_price (e.g. 237.5, 102)
     * - Tiers 2..7: applies pt{N}% markup over trade_price with half-rupee ceiling rule.
     */
    public static function calculateTierPrice(Items $item, int $tier): float
    {
        $tradePrice = round((float) ($item->trade_price ?? 0), 2);
        if ($tradePrice <= 0 || $tier <= 1) {
            return $tradePrice;
        }

        $pct = match ($tier) {
            2 => (float) ($item->pt2 ?? 0),
            3 => (float) ($item->pt3 ?? 0),
            4 => (float) ($item->pt4 ?? 0),
            5 => (float) ($item->pt5 ?? 0),
            6 => (float) ($item->pt6 ?? 0),
            7 => (float) ($item->pt7 ?? 0),
            default => 0.0,
        };

        return $pct > 0
            ? self::roundHalfUp($tradePrice * (1 + $pct / 100))
            : $tradePrice;
    }

    /**
     * Synchronize price changes of a single item across live offers (default) or all offers.
     *
     * @param Items $item
     * @param bool $activeOnly Only sync active live offers (default: true so historical snapshots stay intact)
     * @return int Number of updated offer list items
     */
    public function syncItemPricesForActiveOffers(Items $item, bool $activeOnly = true): int
    {
        $query = OfferList::where('item_id', $item->id);

        if ($activeOnly) {
            $query->whereHas('priceOfferTo', function ($q) {
                $q->where('is_live', true);
            });
        }

        $offerItems = $query->with('priceOfferTo')->get();
        $updatedCount = 0;

        foreach ($offerItems as $offerItem) {
            $this->updateOfferItemPrices($offerItem, $item);
            $updatedCount++;
        }

        Log::info("OfferListSyncService: Synced price changes for Item ID {$item->id} across {$updatedCount} offer items.");

        return $updatedCount;
    }

    /**
     * Synchronize all items within a specific offer list using current Item Master prices.
     *
     * @param int $offerId
     * @return int Number of updated items
     */
    public function syncEntireOffer(int $offerId): int
    {
        $offer = PriceOfferTo::with('items.items')->findOrFail($offerId);
        $updatedCount = 0;

        foreach ($offer->items as $offerItem) {
            if ($offerItem->items) {
                $offerItem->setRelation('priceOfferTo', $offer);
                $this->updateOfferItemPrices($offerItem, $offerItem->items);
                $updatedCount++;
            }
        }

        Log::info("OfferListSyncService: Synced entire Offer ID {$offerId} with current Item Master prices ({$updatedCount} items).");

        return $updatedCount;
    }

    /**
     * Recalculate OfferList prices and scheme on a row based on the parent offer's configured tiers.
     */
    private function updateOfferItemPrices(OfferList $offerItem, Items $item): void
    {
        $offer = $offerItem->priceOfferTo;
        $retailPrice = round((float) ($item->retail ?? 0), 2);
        $offerType = (string) ($offer->offertype ?? '1');

        // Always update MRP from Retail
        $offerItem->mrp = $retailPrice;

        if ($offerType === '1') {
            $cartonTier = (int) ($offer->carton_tier ?: 1);
            $looseTier = (int) ($offer->loose_tier ?: 2);

            $packPrice = self::calculateTierPrice($item, $cartonTier);
            $loosePrice = self::calculateTierPrice($item, $looseTier);

            $offerItem->pack_ctn = $packPrice;
            $offerItem->loos_ctn = $loosePrice;
            $offerItem->price = $loosePrice;
            $offerItem->scheme = $item->scheme ?? null;
        } else {
            $marketTier = (int) ($offer->market_tier ?: 7);
            $tierField = "pt{$marketTier}";
            $selectedPct = $marketTier >= 2 ? (float) ($item->{$tierField} ?? 0) : 0.0;

            if ($selectedPct > 0 || $marketTier <= 1) {
                $marketPrice = self::calculateTierPrice($item, $marketTier);
            } elseif ($marketTier === 7) {
                // Default Market Offer fallback chain: pt7 -> pt6 -> pt5 -> trade_price
                $fallbackTier = ((float) ($item->pt6 ?? 0) > 0) ? 6 : (((float) ($item->pt5 ?? 0) > 0) ? 5 : 1);
                $marketPrice = self::calculateTierPrice($item, $fallbackTier);
            } else {
                $marketPrice = self::calculateTierPrice($item, $marketTier);
            }

            $offerItem->pack_ctn = 0;
            $offerItem->loos_ctn = $marketPrice;
            $offerItem->price = $marketPrice;
            $offerItem->scheme = $item->scheme2 ?? null;
        }

        $offerItem->save();
    }
}
