import React, { useState, useCallback } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Page-scoped banking-style amount privacy state.
 * Always resets to hidden (false) on page load / refresh.
 */
export function usePagePrivacy() {
    const [allVisible, setAllVisible] = useState<boolean>(false);
    const [overrides, setOverrides] = useState<Record<string, boolean>>({});

    const isVisible = useCallback(
        (key: string): boolean => {
            return overrides[key] ?? allVisible;
        },
        [overrides, allVisible]
    );

    const toggleOne = useCallback(
        (key: string) => {
            setOverrides((prev) => {
                const current = prev[key] ?? allVisible;
                return { ...prev, [key]: !current };
            });
        },
        [allVisible]
    );

    const toggleAll = useCallback(() => {
        setAllVisible((prev) => !prev);
        setOverrides({});
    }, []);

    return { allVisible, isVisible, toggleOne, toggleAll };
}

interface PrivacyEyeButtonProps {
    visible: boolean;
    onToggle: () => void;
    variant?: "icon" | "pill";
    size?: "xs" | "sm" | "md";
    className?: string;
    showLabel?: string;
    hideLabel?: string;
}

export function PrivacyEyeButton({
    visible,
    onToggle,
    variant = "icon",
    size = "sm",
    className,
    showLabel = "Show Amounts",
    hideLabel = "Hide Amounts",
}: PrivacyEyeButtonProps) {
    const handleClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        onToggle();
    };

    if (variant === "pill") {
        return (
            <button
                type="button"
                onClick={handleClick}
                title={visible ? hideLabel : showLabel}
                aria-label={visible ? hideLabel : showLabel}
                className={cn(
                    "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-all cursor-pointer select-none",
                    visible
                        ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
                        : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800",
                    className
                )}
            >
                {visible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{visible ? hideLabel : showLabel}</span>
            </button>
        );
    }

    const sizeClasses =
        size === "xs"
            ? "h-6 w-6 rounded-md"
            : size === "md"
                ? "h-8 w-8 rounded-lg"
                : "h-7 w-7 rounded-lg";

    const iconSize = size === "xs" ? "w-3.5 h-3.5" : "w-4 h-4";

    return (
        <button
            type="button"
            onClick={handleClick}
            title={visible ? "Hide amount" : "Show amount"}
            aria-label={visible ? "Hide amount" : "Show amount"}
            className={cn(
                "inline-flex items-center justify-center transition-colors cursor-pointer shrink-0",
                "text-zinc-400 hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/80",
                sizeClasses,
                className
            )}
        >
            {visible ? <EyeOff className={iconSize} /> : <Eye className={iconSize} />}
        </button>
    );
}

interface MaskedAmountProps {
    visible: boolean;
    children: React.ReactNode;
    mask?: string;
    className?: string;
}

export function MaskedAmount({
    visible,
    children,
    mask = "••••••",
    className,
}: MaskedAmountProps) {
    if (visible) {
        return <>{children}</>;
    }
    return (
        <span
            aria-label="Amount hidden"
            className={cn("select-none tracking-[0.18em] font-mono opacity-65", className)}
        >
            {mask}
        </span>
    );
}
