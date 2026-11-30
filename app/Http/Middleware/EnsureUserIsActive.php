<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsActive
{
    /**
     * Immediately log out any authenticated web staff user whose status is not active.
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (Auth::guard('web')->check() && !$request->is('logout')) {
            $user = Auth::guard('web')->user();
            $status = strtolower((string) ($user->status ?? 'active'));

            if ($status !== 'active') {
                Auth::guard('web')->logout();
                $request->session()->invalidate();
                $request->session()->regenerateToken();

                if ($request->expectsJson() && !$request->header('X-Inertia')) {
                    return response()->json([
                        'message' => 'Your login access has been deactivated. Please contact your administrator.',
                    ], 403);
                }

                return redirect('/login')->withErrors([
                    'email' => 'Your login access has been deactivated. Please contact your administrator.',
                ]);
            }
        }

        return $next($request);
    }
}
