<?php

namespace App\Support;

use Barryvdh\DomPDF\Facade\Pdf;
use Barryvdh\DomPDF\PDF as DomPdfWrapper;

class ThermalPdf
{
    /**
     * Render a Blade view as a single continuous 80mm thermal PDF page whose height
     * matches the exact rendered DomPDF content height (preventing split footers
     * on Page 2 and excess trailing whitespace).
     */
    public static function loadView(
        string $view,
        array $data = [],
        float $widthPt = 226.77,
        int $bottomPaddingPt = 20
    ): DomPdfWrapper {
        $html = view($view, $data)->render();

        // Pass 1: measure exact content height on a tall virtual roll
        $virtualMaxPt = 14400.0;
        $probe = Pdf::loadHTML($html)->setPaper([0, 0, $widthPt, $virtualMaxPt], 'portrait');
        $dompdf = $probe->getDomPDF();
        $maxY = 0.0;

        $dompdf->setCallbacks([
            'thermal_measure' => [
                'event' => 'end_frame',
                'f' => function ($frame) use (&$maxY, $virtualMaxPt) {
                    $box = $frame->get_padding_box();
                    $y = (float) ($box['y'] ?? 0);
                    $h = (float) ($box['h'] ?? 0);
                    $bottom = $y + $h;
                    if ($bottom > $maxY && $bottom < ($virtualMaxPt - 100)) {
                        $maxY = $bottom;
                    }
                },
            ],
        ]);
        $dompdf->render();

        $exactHeight = $maxY > 0
            ? min(14400, max(200, (int) ceil($maxY) + $bottomPaddingPt))
            : 480;

        // Pass 2: render final single-page thermal PDF at the exact measured height
        return Pdf::loadHTML($html)->setPaper([0, 0, $widthPt, $exactHeight], 'portrait');
    }
}
