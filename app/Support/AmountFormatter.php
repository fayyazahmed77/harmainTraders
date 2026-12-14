<?php

namespace App\Support;

class AmountFormatter
{
    /**
     * Format numeric amounts without trailing ".00" for whole numbers
     * (e.g. 7384.00 -> "7,384", 0.00 -> "0"), while preserving real decimals (4.65 -> "4.65").
     */
    public static function format(mixed $value): string
    {
        $num = is_numeric($value) ? (float) $value : 0.0;
        if (abs($num) < 0.005) {
            return '0';
        }
        $formatted = number_format($num, 2, '.', ',');
        return rtrim(rtrim($formatted, '0'), '.');
    }

    /**
     * Recover a clean discount percentage from stored rupee discount and gross line amount.
     * Snaps tiny 2-decimal storage drift back to the exact 0.5-step or 0.1-step percentage
     * when forward-multiplying gross by that candidate reproduces the exact stored discount,
     * while preserving genuine fractional rates like 4.76% or 0.35%.
     */
    public static function discountPercent(mixed $discount, mixed $gross): string
    {
        $disc = is_numeric($discount) ? (float) $discount : 0.0;
        $base = is_numeric($gross) ? (float) $gross : 0.0;

        if ($disc <= 0 || $base <= 0) {
            return '0';
        }

        $pct = ($disc / $base) * 100;

        $halfStep = round($pct * 2) / 2;
        if ($halfStep > 0 && abs(round($base * ($halfStep / 100), 2) - round($disc, 2)) < 0.005) {
            $pct = $halfStep;
        } else {
            $tenthStep = round($pct, 1);
            if ($tenthStep > 0 && abs(round($base * ($tenthStep / 100), 2) - round($disc, 2)) < 0.005) {
                $pct = $tenthStep;
            }
        }

        return self::format($pct);
    }
}
