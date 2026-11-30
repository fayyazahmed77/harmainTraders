<?php

namespace App\Http\Controllers;

use App\Models\Account;
use App\Services\PhoneNormalizer;
use App\Services\WhatsAppSlipService;
use Illuminate\Http\Request;

class WhatsAppSlipController extends Controller
{
    public function __construct(private WhatsAppSlipService $slipService)
    {
    }

    public function prepare(string $type, int $id)
    {
        abort_unless(in_array($type, WhatsAppSlipService::VALID_TYPES, true), 404);

        return response()->json($this->slipService->prepare($type, $id));
    }

    public function download(string $type, int $id)
    {
        abort_unless(in_array($type, WhatsAppSlipService::VALID_TYPES, true), 404);

        $result = $this->slipService->generateA4Pdf($type, $id);

        return $result['pdf']->download($result['filename']);
    }

    public function signedPdf(Request $request, string $type, int $id)
    {
        abort_unless(in_array($type, WhatsAppSlipService::VALID_TYPES, true), 404);

        $result = $this->slipService->generateA4Pdf($type, $id);

        if ($request->boolean('download')) {
            return $result['pdf']->download($result['filename']);
        }

        return $result['pdf']->stream($result['filename']);
    }

    public function savePhone(Request $request)
    {
        $validated = $request->validate([
            'account_id' => 'required|integer|exists:accounts,id',
            'phone' => 'required|string|max:30',
        ]);

        $account = Account::findOrFail($validated['account_id']);
        $normalizedLocal = PhoneNormalizer::normalizeLocal($validated['phone']) ?: trim($validated['phone']);
        $account->mobile = $normalizedLocal;
        $account->save();

        return response()->json([
            'success' => true,
            'phone_raw' => $normalizedLocal,
            'phone_wa' => PhoneNormalizer::normalizeWhatsApp($normalizedLocal),
        ]);
    }
}
