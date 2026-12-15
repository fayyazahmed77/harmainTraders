import React, { useEffect, useMemo, useState } from 'react';
import { X, Sparkles, Clock, Tag, ArrowRight } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { getItemBrandName, getOfferItemRates } from '../LiveOffers';

const DEFAULT_IMAGE = "https://placehold.co/400x400/f8fafc/cbd5e1?text=No+Image";

export interface PromoDealItem {
    offer_item_id: number;
    item_id: number;
    discount_percent: number;
}

export interface PromoOfferData {
    id: number;
    offertype?: string;
    updated_at?: string | null;
    promo_enabled?: boolean;
    promo_title?: string | null;
    promo_content?: string | null;
    promo_image_url?: string | null;
    promo_discount_percent?: number | null;
    promo_expires_at?: string | null;
    promo_deals?: PromoDealItem[] | null;
    items?: any[];
}

interface OfferPromoDialogProps {
    offer: PromoOfferData | null;
    formatCurrency?: (val: number) => string;
    onSelectItem?: (offerItem: any) => void;
}

interface CountdownState {
    expired: boolean;
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
}

function computeCountdown(expiresAt: string | null | undefined): CountdownState | null {
    if (!expiresAt) return null;
    const targetMs = new Date(expiresAt).getTime();
    if (Number.isNaN(targetMs)) return null;
    const diff = targetMs - Date.now();
    if (diff <= 0) {
        return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
    }
    const totalSec = Math.floor(diff / 1000);
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;
    return { expired: false, days, hours, minutes, seconds };
}

const pad2 = (n: number) => String(n).padStart(2, '0');

export const OfferPromoDialog: React.FC<OfferPromoDialogProps> = ({
    offer,
    formatCurrency,
    onSelectItem,
}) => {
    const [open, setOpen] = useState(false);
    const [countdown, setCountdown] = useState<CountdownState | null>(() =>
        computeCountdown(offer?.promo_expires_at)
    );

    const fmt = (val: number) => {
        if (formatCurrency) return formatCurrency(val);
        return `Rs ${Number(val || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
    };

    // Resolve featured deal items from offer.items
    const resolvedDeals = useMemo(() => {
        if (!offer?.promo_deals || !Array.isArray(offer.promo_deals) || !offer.items?.length) {
            return [];
        }
        const byOfferItemId = new Map<number, any>();
        offer.items.forEach((it: any) => byOfferItemId.set(Number(it.id), it));

        return offer.promo_deals
            .map((deal) => {
                const offerItem = byOfferItemId.get(Number(deal.offer_item_id));
                if (!offerItem || !offerItem.items) return null;
                const { cartonRate, looseRate, singleRate } = getOfferItemRates(offerItem);
                const originalRate = cartonRate || looseRate || singleRate || 0;
                const pct = Math.max(0, Math.min(100, Number(deal.discount_percent || 0)));
                const dealRate = pct > 0 ? Math.max(0, Math.round(originalRate * (1 - pct / 100) * 100) / 100) : originalRate;
                const prod = offerItem.items;
                const img = prod.primary_image_url || prod.images?.[0]?.url || DEFAULT_IMAGE;
                return {
                    offerItem: { ...offerItem, offertype: offer.offertype || '1' },
                    title: prod.title || 'Product',
                    brand: getItemBrandName(prod) || 'Haramain Direct',
                    img,
                    pct,
                    originalRate,
                    dealRate,
                };
            })
            .filter(Boolean) as Array<{
                offerItem: any;
                title: string;
                brand: string;
                img: string;
                pct: number;
                originalRate: number;
                dealRate: number;
            }>;
    }, [offer]);

    const headlineDiscount = useMemo(() => {
        if (offer?.promo_discount_percent && Number(offer.promo_discount_percent) > 0) {
            return Number(offer.promo_discount_percent);
        }
        if (resolvedDeals.length > 0) {
            const maxPct = Math.max(...resolvedDeals.map((d) => d.pct));
            return maxPct > 0 ? maxPct : null;
        }
        return null;
    }, [offer?.promo_discount_percent, resolvedDeals]);

    const isExpired = Boolean(countdown?.expired);

    const hasPromo = Boolean(
        offer &&
        offer.promo_enabled &&
        !isExpired &&
        (offer.promo_image_url || offer.promo_title?.trim() || offer.promo_content?.trim() || resolvedDeals.length > 0)
    );

    const storageKey = offer
        ? `offer_promo_seen_${offer.id}_${offer.updated_at || 'v1'}`
        : null;

    // Live countdown ticker
    useEffect(() => {
        if (!offer?.promo_expires_at) {
            setCountdown(null);
            return;
        }
        const tick = () => {
            const next = computeCountdown(offer.promo_expires_at);
            setCountdown(next);
            if (next?.expired) {
                setOpen(false);
            }
        };
        tick();
        const interval = setInterval(tick, 1000);
        return () => clearInterval(interval);
    }, [offer?.promo_expires_at]);

    // Auto-open once per browser session
    useEffect(() => {
        if (!hasPromo || !storageKey) return;
        try {
            if (sessionStorage.getItem(storageKey)) {
                return;
            }
        } catch {
            // Ignore storage restrictions
        }
        setOpen(true);
    }, [hasPromo, storageKey]);

    const handleClose = (nextOpen: boolean) => {
        if (!nextOpen && storageKey) {
            try {
                sessionStorage.setItem(storageKey, '1');
            } catch {
                // Ignore storage restrictions
            }
        }
        setOpen(nextOpen);
    };

    const handleDealClick = (offerItem: any) => {
        handleClose(false);
        if (onSelectItem) {
            onSelectItem(offerItem);
        }
    };

    if (!hasPromo || !offer) return null;

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="max-w-lg sm:max-w-xl w-[94vw] sm:w-full rounded-2xl sm:rounded-3xl p-0 overflow-hidden border border-border/70 shadow-2xl [&>button]:hidden bg-surface-1 max-h-[92dvh] flex flex-col duration-150">
                <div className="flex flex-col overflow-y-auto custom-scrollbar">
                    {/* Close Button */}
                    <button
                        type="button"
                        onClick={() => handleClose(false)}
                        aria-label="Close promotional dialog"
                        className="absolute top-3 right-3 h-8 w-8 rounded-full bg-surface-1/95 backdrop-blur-md border border-border/70 text-text-primary flex items-center justify-center hover:bg-surface-2 transition-colors z-30 shadow-md active:scale-95"
                    >
                        <X size={16} />
                    </button>

                    {/* Hero Image Showcase */}
                    {offer.promo_image_url && (
                        <div className="relative w-full bg-white dark:bg-surface-2 border-b border-border/60 shrink-0 flex items-center justify-center p-3 sm:p-5">
                            {headlineDiscount !== null && (
                                <div className="absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber text-surface-0 font-sans font-extrabold text-[11px] sm:text-xs tracking-wide shadow-lg shadow-amber/25">
                                    <Tag className="w-3.5 h-3.5" />
                                    <span>UP TO {headlineDiscount}% OFF</span>
                                </div>
                            )}
                            <img
                                src={offer.promo_image_url}
                                alt={offer.promo_title || 'Promotional Offer'}
                                className="w-full max-h-48 sm:max-h-60 object-contain rounded-xl"
                            />
                        </div>
                    )}

                    {/* Countdown Timer Strip */}
                    {countdown && !countdown.expired && (
                        <div className="px-4 sm:px-6 py-2.5 bg-zinc-950 dark:bg-surface-0 text-white border-b border-border/40 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-sans font-bold uppercase tracking-wider text-amber">
                                <Clock className="w-3.5 h-3.5 shrink-0" />
                                <span>Deal Ends In</span>
                            </div>
                            <div className="flex items-center gap-1.5 font-mono-jet tabular-nums">
                                {[
                                    { label: 'D', value: pad2(countdown.days) },
                                    { label: 'H', value: pad2(countdown.hours) },
                                    { label: 'M', value: pad2(countdown.minutes) },
                                    { label: 'S', value: pad2(countdown.seconds) },
                                ].map((unit, idx) => (
                                    <React.Fragment key={unit.label}>
                                        <div className="flex items-baseline gap-0.5 bg-white/10 border border-white/10 rounded-lg px-2 py-1">
                                            <span className="text-xs sm:text-sm font-black text-white leading-none">{unit.value}</span>
                                            <span className="text-[9px] font-bold text-amber leading-none">{unit.label}</span>
                                        </div>
                                        {idx < 3 && <span className="text-white/40 font-bold text-xs">:</span>}
                                    </React.Fragment>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Promotional Body */}
                    <div className="p-4 sm:p-6 space-y-4">
                        {/* Badge + Title + Description */}
                        <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-mono-jet font-black tracking-widest text-amber uppercase bg-amber/10 px-2 py-0.5 rounded-md border border-amber/20">
                                    <Sparkles className="w-3 h-3" />
                                    {resolvedDeals.length > 0 ? 'Limited Time Deal' : 'Special Announcement'}
                                </span>
                                {!offer.promo_image_url && headlineDiscount !== null && (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-sans font-extrabold text-surface-0 bg-amber px-2 py-0.5 rounded-md">
                                        UP TO {headlineDiscount}% OFF
                                    </span>
                                )}
                            </div>

                            {offer.promo_title && (
                                <h2 className="font-sans font-extrabold text-lg sm:text-xl text-text-primary tracking-normal leading-snug">
                                    {offer.promo_title}
                                </h2>
                            )}

                            {offer.promo_content && (
                                <p className="font-sans text-xs sm:text-sm text-text-secondary leading-relaxed whitespace-pre-line">
                                    {offer.promo_content}
                                </p>
                            )}
                        </div>

                        {/* Featured Deal Items Showcase */}
                        {resolvedDeals.length > 0 && (
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <span className="text-[10px] sm:text-[11px] font-mono-jet font-black uppercase tracking-wider text-text-muted">
                                        Featured Deal Items ({resolvedDeals.length})
                                    </span>
                                    <span className="text-[10px] font-sans text-text-muted">Tap item to view</span>
                                </div>

                                <div className={`grid gap-2.5 ${resolvedDeals.length > 1 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
                                    {resolvedDeals.map((deal) => (
                                        <button
                                            key={deal.offerItem.id}
                                            type="button"
                                            onClick={() => handleDealClick(deal.offerItem)}
                                            className="group text-left p-2.5 rounded-xl bg-surface-2/70 hover:bg-surface-2 border border-border hover:border-amber/50 transition-all flex items-center gap-3 active:scale-[0.98]"
                                        >
                                            <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-lg bg-white dark:bg-surface-1 border border-border/60 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                                                <img
                                                    src={deal.img}
                                                    alt={deal.title}
                                                    onError={(e) => ((e.target as HTMLImageElement).src = DEFAULT_IMAGE)}
                                                    className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
                                                />
                                            </div>
                                            <div className="min-w-0 flex-1 space-y-1">
                                                <div className="flex items-center justify-between gap-1.5">
                                                    <span className="text-[9px] font-mono-jet font-bold uppercase text-text-muted truncate">
                                                        {deal.brand}
                                                    </span>
                                                    {deal.pct > 0 && (
                                                        <span className="text-[9px] sm:text-[10px] font-sans font-extrabold text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border border-emerald-500/25 px-1.5 py-0.5 rounded-md shrink-0">
                                                            {deal.pct}% OFF
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="font-sans font-bold text-xs sm:text-[13px] text-text-primary group-hover:text-amber transition-colors line-clamp-2 leading-snug">
                                                    {deal.title}
                                                </p>
                                                <div className="flex items-baseline gap-1.5 font-mono-jet">
                                                    <span className="text-xs sm:text-sm font-black text-amber">
                                                        {fmt(deal.dealRate)}
                                                    </span>
                                                    {deal.pct > 0 && deal.originalRate > deal.dealRate && (
                                                        <span className="text-[10px] text-text-muted line-through">
                                                            {fmt(deal.originalRate)}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Primary CTA */}
                        <Button
                            type="button"
                            onClick={() => handleClose(false)}
                            className="w-full h-11 rounded-xl bg-amber hover:bg-amber-bright text-surface-0 font-sans font-bold uppercase tracking-wider text-xs sm:text-sm shadow-lg shadow-amber/20 transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
                        >
                            <span>Explore All Offers</span>
                            <ArrowRight className="w-4 h-4" />
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};
