import React, { useState, useEffect, useRef, useCallback } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface HeroSliderItem {
    id: number;
    title?: string | null;
    image_path?: string;
    image_url: string;
    sort_order?: number;
}

interface OfferHeroSliderProps {
    sliders?: HeroSliderItem[];
    autoPlayMs?: number;
}

export const OfferHeroSlider: React.FC<OfferHeroSliderProps> = React.memo(function OfferHeroSlider({
    sliders = [],
    autoPlayMs = 4500,
}) {
    const validSliders = sliders.filter((s) => Boolean(s?.image_url));
    const count = validSliders.length;

    const [activeIndex, setActiveIndex] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const touchStartX = useRef<number | null>(null);

    // Keep index in bounds if sliders prop updates
    useEffect(() => {
        if (activeIndex >= count && count > 0) {
            setActiveIndex(0);
        }
    }, [count, activeIndex]);

    const goNext = useCallback(() => {
        if (count <= 1) return;
        setActiveIndex((prev) => (prev + 1) % count);
    }, [count]);

    const goPrev = useCallback(() => {
        if (count <= 1) return;
        setActiveIndex((prev) => (prev - 1 + count) % count);
    }, [count]);

    // Auto-play timer
    useEffect(() => {
        if (count <= 1 || isPaused) return;
        const timer = window.setInterval(goNext, autoPlayMs);
        return () => window.clearInterval(timer);
    }, [count, isPaused, autoPlayMs, goNext]);

    if (count === 0) {
        return null;
    }

    const handleTouchStart = (e: React.TouchEvent) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
        setIsPaused(true);
    };

    const handleTouchEnd = (e: React.TouchEvent) => {
        if (touchStartX.current !== null && count > 1) {
            const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
            const diff = touchStartX.current - endX;
            if (Math.abs(diff) > 40) {
                if (diff > 0) goNext();
                else goPrev();
            }
        }
        touchStartX.current = null;
        setIsPaused(false);
    };

    return (
        <section
            aria-label="Promotional Banners"
            className="w-full max-w-[1800px] mx-auto px-2.5 sm:px-4 pt-2.5 sm:pt-3 pb-1 animate-offer-fade-in"
        >
            <div
                onMouseEnter={() => setIsPaused(true)}
                onMouseLeave={() => setIsPaused(false)}
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                className="relative w-full overflow-hidden rounded-xl sm:rounded-2xl border border-border/70 bg-surface-1 shadow-md hover:shadow-xl hover:shadow-amber/10 transition-shadow duration-300 group select-none"
            >
                {/* Sliding Track */}
                <div
                    className="flex transition-transform duration-500 ease-out will-change-transform"
                    style={{ transform: `translate3d(-${activeIndex * 100}%, 0, 0)` }}
                >
                    {validSliders.map((slide, idx) => (
                        <div
                            key={slide.id}
                            className="w-full shrink-0 aspect-[16/6] sm:aspect-[16/4.5] lg:aspect-[16/3.8] max-h-[400px] bg-surface-2 overflow-hidden"
                        >
                            <img
                                src={slide.image_url}
                                alt={slide.title || `Offer Banner ${idx + 1}`}
                                loading={idx === 0 ? "eager" : "lazy"}
                                decoding="async"
                                draggable={false}
                                className="w-full h-full object-cover object-center block"
                            />
                        </div>
                    ))}
                </div>

                {/* Left / Right Navigation Arrows (Multi-slide only) */}
                {count > 1 && (
                    <>
                        <button
                            type="button"
                            onClick={goPrev}
                            aria-label="Previous slide"
                            className="hidden sm:flex absolute left-2.5 md:left-4 top-1/2 -translate-y-1/2 w-9 h-9 md:w-10 md:h-10 rounded-full bg-black/40 hover:bg-amber text-white items-center justify-center backdrop-blur-sm opacity-0 group-hover:opacity-100 hover:scale-110 active:scale-95 transition-all duration-200 shadow-lg cursor-pointer"
                        >
                            <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button
                            type="button"
                            onClick={goNext}
                            aria-label="Next slide"
                            className="hidden sm:flex absolute right-2.5 md:right-4 top-1/2 -translate-y-1/2 w-9 h-9 md:w-10 md:h-10 rounded-full bg-black/40 hover:bg-amber text-white items-center justify-center backdrop-blur-sm opacity-0 group-hover:opacity-100 hover:scale-110 active:scale-95 transition-all duration-200 shadow-lg cursor-pointer"
                        >
                            <ChevronRight className="w-5 h-5" />
                        </button>

                        {/* Pagination Dots */}
                        <div className="absolute bottom-2 sm:bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 sm:gap-2 px-2.5 py-1 rounded-full bg-black/30 backdrop-blur-sm border border-white/10">
                            {validSliders.map((slide, idx) => {
                                const isActive = idx === activeIndex;
                                return (
                                    <button
                                        key={slide.id}
                                        type="button"
                                        onClick={() => setActiveIndex(idx)}
                                        aria-label={`Go to slide ${idx + 1}`}
                                        className={cn(
                                            "rounded-full transition-all duration-300 cursor-pointer",
                                            isActive
                                                ? "w-5 sm:w-6 h-2 bg-gradient-to-r from-amber to-orange-500 shadow-sm shadow-amber/50"
                                                : "w-2 h-2 bg-white/75 hover:bg-white hover:scale-125"
                                        )}
                                    />
                                );
                            })}
                        </div>
                    </>
                )}
            </div>
        </section>
    );
});
