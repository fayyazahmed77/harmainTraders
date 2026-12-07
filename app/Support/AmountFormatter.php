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
}
