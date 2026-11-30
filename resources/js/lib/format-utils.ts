import { format, isValid } from 'date-fns';

export function formatSafeDate(date: any, formatStr: string = 'dd MMM yy', fallback: string = '---') {
    if (!date) return fallback;
    const d = new Date(date);
    return isValid(d) ? format(d, formatStr) : fallback;
}

export function formatPercent(val: number | string | null | undefined): string {
    const num = Number(val) || 0;
    if (Math.abs(num) < 0.005) return '0%';
    const rounded = Math.round(num * 100) / 100;
    return `${parseFloat(rounded.toFixed(2))}%`;
}

/**
 * Round trade price using business half-rupee ceiling rule:
 * - .00 -> exact whole number
 * - .01 to .49 -> .50
 * - .50 to .99 -> next whole number (+1)
 */
export function roundTradePrice(val: number): number {
    if (!Number.isFinite(val) || val <= 0) return 0;
    const cents = Math.round(val * 100);
    const whole = Math.floor(cents / 100);
    const frac = cents % 100;
    if (frac === 0) return whole;
    if (frac <= 49) return whole + 0.5;
    return whole + 1;
}
