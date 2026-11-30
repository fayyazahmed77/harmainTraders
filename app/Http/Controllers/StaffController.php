<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Spatie\Permission\Models\Role;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Routing\Controllers\HasMiddleware;
use Illuminate\Routing\Controllers\Middleware;

class StaffController extends Controller implements HasMiddleware
{
    public static function middleware(): array
    {
        return [
            new Middleware('permission:manage staff'),
        ];
    }
    /**
     * Display a listing of the staff.
     */
    public function index()
    {
        $staff = User::with('roles')->get();

        return Inertia::render('Staff/Index', [
            'staff' => $staff,
        ]);
    }

    /**
     * Show the form for creating a new staff member.
     */
    public function create()
    {
        $roles = Role::all();
        $shifts = \App\Models\Shift::where('is_active', true)->get(['id', 'name']);
        return Inertia::render('Staff/Create', [
            'roles' => $roles,
            'shifts' => $shifts,
        ]);
    }

    /**
     * Store a newly created staff member in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'phone' => 'nullable|string|max:20',
            'password' => 'required|string|min:8|confirmed',
            'roles' => 'array',
            'shift_id' => 'nullable|exists:shifts,id',
        ]);

        DB::beginTransaction();
        try {
            $user = User::create([
                'name' => $request->name,
                'email' => $request->email,
                'phone' => $request->phone,
                'password' => Hash::make($request->password),
                'country' => $request->country,
                'status' => $request->status ? 'active' : 'inactive',
                'job_title' => $request->job_title,
                'department' => $request->department,
                'bio' => $request->bio,
                'linkedin_url' => $request->linkedin_url,
                'facebook_url' => $request->facebook_url,
                'instagram_url' => $request->instagram_url,
                'twitter_url' => $request->twitter_url,
                'portfolio_url' => $request->portfolio_url,
                'shift_id' => $request->shift_id,
            ]);

            if ($request->has('roles')) {
                $user->syncRoles($request->roles);
            }

            // Image handling (if provided)
            if ($request->hasFile('image')) {
                $path = $request->file('image')->store('staff/profiles', 'public');
                $user->update(['image' => $path]);
            }

            DB::commit();
            return redirect()->route('staff.index')->with('success', 'Staff member created successfully.');
        } catch (\Exception $e) {
            DB::rollBack();
            return back()->with('error', 'Failed to create staff member: ' . $e->getMessage());
        }
    }

    /**
     * Display the specified staff member.
     */
    public function show($id)
    {
        $user = User::with('roles')->findOrFail($id);
        return Inertia::render('Staff/Show', [
            'staff' => $user,
        ]);
    }

    /**
     * Show the form for editing the specified staff member.
     */
    public function edit($id)
    {
        $user = User::with('roles')->findOrFail($id);
        $roles = Role::all();
        $userRoles = $user->roles->pluck('name')->toArray();
        $shifts = \App\Models\Shift::where('is_active', true)->get(['id', 'name']);

        return Inertia::render('Staff/Edit', [
            'staff' => $user,
            'roles' => $roles,
            'userRoles' => $userRoles,
            'shifts' => $shifts,
        ]);
    }

    /**
     * Update the specified staff member in storage.
     */
    public function update(Request $request, $id)
    {
        // Prevent role escalation: only admins can change roles
        // Gate::before already handles Admin bypass
        if ($request->has('roles') && !auth()->user()->hasRole('Admin')) {
            abort(403, 'You are not authorized to assign roles.');
        }

        $user = User::findOrFail($id);

        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users,email,' . $user->id,
            'phone' => 'nullable|string|max:20',
            'password' => 'nullable|string|min:8|confirmed',
            'roles' => 'array',
            'shift_id' => 'nullable|exists:shifts,id',
        ]);

        DB::beginTransaction();
        try {
            $data = [
                'name' => $request->name,
                'email' => $request->email,
                'phone' => $request->phone,
                'country' => $request->country,
                'status' => $request->status ? 'active' : 'inactive',
                'job_title' => $request->job_title,
                'department' => $request->department,
                'bio' => $request->bio,
                'linkedin_url' => $request->linkedin_url,
                'facebook_url' => $request->facebook_url,
                'instagram_url' => $request->instagram_url,
                'twitter_url' => $request->twitter_url,
                'portfolio_url' => $request->portfolio_url,
                'shift_id' => $request->shift_id,
            ];

            if ($request->filled('password')) {
                $data['password'] = Hash::make($request->password);
            }

            $user->update($data);

            if ($data['status'] === 'inactive') {
                $this->revokeUserSessions([$user->id]);
            }

            if ($request->has('roles')) {
                $user->syncRoles($request->roles);
            }

            // Image handling
            if ($request->hasFile('image')) {
                $path = $request->file('image')->store('staff/profiles', 'public');
                $user->update(['image' => $path]);
            }

            DB::commit();
            return redirect()->route('staff.index')->with('success', 'Staff member updated successfully.');
        } catch (\Exception $e) {
            DB::rollBack();
            return back()->with('error', 'Failed to update staff member: ' . $e->getMessage());
        }
    }

    /**
     * Bulk activate or deactivate login access for selected staff members.
     */
    public function bulkStatus(Request $request)
    {
        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'integer|exists:users,id',
            'status' => 'required|in:active,inactive',
        ]);

        $status = $validated['status'];
        $requestedIds = collect($validated['ids'])->map(fn($id) => (int) $id)->unique()->values();
        $skippedSelfOrPrimary = false;

        if ($status === 'inactive') {
            $currentUserId = (int) auth()->id();
            $filteredIds = $requestedIds->reject(function ($id) use ($currentUserId, &$skippedSelfOrPrimary) {
                if ($id === $currentUserId || $id === 1) {
                    $skippedSelfOrPrimary = true;
                    return true;
                }
                return false;
            })->values();
        } else {
            $filteredIds = $requestedIds;
        }

        if ($filteredIds->isEmpty()) {
            return back()->with('error', 'Selected account(s) are protected and cannot be deactivated.');
        }

        $targetIds = $filteredIds->all();

        DB::transaction(function () use ($targetIds, $status) {
            $update = ['status' => $status];
            if ($status === 'inactive') {
                $update['remember_token'] = null;
            }
            User::whereIn('id', $targetIds)->update($update);

            if ($status === 'inactive') {
                $this->revokeUserSessions($targetIds);
            }
        });

        $count = count($targetIds);
        $actionLabel = $status === 'inactive' ? 'deactivated' : 'activated';
        $msg = "{$count} staff member" . ($count === 1 ? '' : 's') . " login access {$actionLabel}.";
        if ($skippedSelfOrPrimary) {
            $msg .= ' (Protected account skipped.)';
        }

        return back()->with('success', $msg);
    }

    /**
     * Immediately invalidate all active database sessions for the given user IDs.
     */
    private function revokeUserSessions(array $userIds): void
    {
        if (empty($userIds)) {
            return;
        }
        if (Schema::hasTable('sessions')) {
            DB::table('sessions')->whereIn('user_id', $userIds)->delete();
        }
    }

    /**
     * Remove the specified staff member from storage.
     */
    public function destroy($id)
    {
        $user = User::findOrFail($id);
        $user->delete();
        return redirect()->route('staff.index')->with('success', 'Staff member deleted successfully.');
    }
}
