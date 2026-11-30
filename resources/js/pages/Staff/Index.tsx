import React from "react";
import { AppSidebar } from "@/components/app-sidebar";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { SiteHeader } from "@/components/site-header";
import { Card } from "@/components/ui/card";
import { BreadcrumbItem } from "@/types";
import { MoreHorizontal, Pencil, Plus, Mail, Phone, Search, MapPin, X, Eye, Trash2, ShieldOff, ShieldCheck, CheckSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Link, router, Head, usePage } from "@inertiajs/react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { Heading } from "@/components/ui/Heading";
import { toast } from "sonner";

interface User {
    id: number;
    name: string;
    email: string;
    phone?: string;
    image?: string;
    status: string;
    country?: string;
    created_at: string;
    roles: { id: number; name: string }[];
}

interface Props {
    staff: User[];
    [key: string]: unknown;
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: "Staff", href: "/staff" },
    { title: "List", href: "#" },
];

const PREMIUM_ROUNDING = "rounded-xl";

export default function StaffIndex({ staff }: Props) {
    const pageProps = usePage().props as any;
    const currentUserId = Number(pageProps?.auth?.user?.id || 0);

    const [search, setSearch] = React.useState("");
    const [roleFilter, setRoleFilter] = React.useState("all");
    const [statusFilter, setStatusFilter] = React.useState("all");
    const [selectedIds, setSelectedIds] = React.useState<number[]>([]);
    const [confirmDeactivateOpen, setConfirmDeactivateOpen] = React.useState(false);
    const [pendingActionIds, setPendingActionIds] = React.useState<number[]>([]);
    const [isUpdatingStatus, setIsUpdatingStatus] = React.useState(false);

    const isProtectedUser = (user: User) => user.id === currentUserId || user.id === 1;

    // Derive unique roles from staff list
    const allRoles = React.useMemo(() => {
        const roleSet = new Set<string>();
        staff.forEach(u => u.roles.forEach(r => roleSet.add(r.name)));
        return Array.from(roleSet).sort();
    }, [staff]);

    // Filtered staff
    const filteredStaff = React.useMemo(() => {
        return staff.filter(u => {
            const matchesSearch =
                search === "" ||
                u.name.toLowerCase().includes(search.toLowerCase()) ||
                u.email.toLowerCase().includes(search.toLowerCase());

            const matchesRole =
                roleFilter === "all" ||
                u.roles.some(r => r.name === roleFilter);

            const matchesStatus =
                statusFilter === "all" ||
                u.status === statusFilter;

            return matchesSearch && matchesRole && matchesStatus;
        });
    }, [staff, search, roleFilter, statusFilter]);

    const selectableFilteredStaff = React.useMemo(
        () => filteredStaff.filter((u) => !isProtectedUser(u)),
        [filteredStaff, currentUserId]
    );

    const allFilteredSelected =
        selectableFilteredStaff.length > 0 &&
        selectableFilteredStaff.every((u) => selectedIds.includes(u.id));

    const someFilteredSelected =
        !allFilteredSelected &&
        selectableFilteredStaff.some((u) => selectedIds.includes(u.id));

    const activeCount = React.useMemo(() => staff.filter(u => u.status === 'active').length, [staff]);
    const inactiveCount = staff.length - activeCount;

    const selectedUsers = React.useMemo(
        () => staff.filter((u) => selectedIds.includes(u.id)),
        [staff, selectedIds]
    );

    const pendingDeactivateUsers = React.useMemo(
        () => staff.filter((u) => pendingActionIds.includes(u.id)),
        [staff, pendingActionIds]
    );

    const toggleSelectAll = (checked: boolean) => {
        if (checked) {
            const merged = new Set([...selectedIds, ...selectableFilteredStaff.map((u) => u.id)]);
            setSelectedIds(Array.from(merged));
        } else {
            const filteredIdSet = new Set(selectableFilteredStaff.map((u) => u.id));
            setSelectedIds((prev) => prev.filter((id) => !filteredIdSet.has(id)));
        }
    };

    const toggleRow = (id: number, checked: boolean) => {
        setSelectedIds((prev) =>
            checked ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter((item) => item !== id)
        );
    };

    const submitBulkStatus = (ids: number[], status: "active" | "inactive") => {
        if (ids.length === 0 || isUpdatingStatus) return;
        setIsUpdatingStatus(true);
        router.post(
            "/staff/bulk-status",
            { ids, status },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
                    setConfirmDeactivateOpen(false);
                    setPendingActionIds([]);
                    toast.success(
                        status === "inactive"
                            ? `Deactivated login access for ${ids.length} staff member${ids.length === 1 ? "" : "s"}.`
                            : `Activated login access for ${ids.length} staff member${ids.length === 1 ? "" : "s"}.`
                    );
                },
                onError: () => {
                    toast.error("Failed to update staff login access.");
                },
                onFinish: () => {
                    setIsUpdatingStatus(false);
                },
            }
        );
    };

    const requestDeactivate = (ids: number[]) => {
        const eligible = ids.filter((id) => id !== currentUserId && id !== 1);
        if (eligible.length === 0) {
            toast.error("Protected accounts cannot be deactivated.");
            return;
        }
        setPendingActionIds(eligible);
        setConfirmDeactivateOpen(true);
    };

    const hasActiveFilters = search !== "" || roleFilter !== "all" || statusFilter !== "all";

    const clearFilters = () => {
        setSearch("");
        setRoleFilter("all");
        setStatusFilter("all");
    };

    const handleDelete = (id: number) => {
        router.delete(`/staff/${id}`);
    };

    return (
        <SidebarProvider>
            <Head title="Staff List" />
            <AppSidebar variant="inset" />
            <SidebarInset className="bg-zinc-50 dark:bg-zinc-950">
                <SiteHeader breadcrumbs={breadcrumbs} />

                <div className="flex-1 w-full h-full overflow-y-auto custom-scrollbar">
                    <div className="max-w-[1600px] mx-auto p-4 md:p-8 space-y-8">
                        <motion.div
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="flex flex-col md:flex-row md:items-end justify-between gap-4"
                        >
                            <Heading
                                title="Staff"
                                description="Manage system users, field staff, and office personnel"
                            />
                            <Button asChild className="bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-xl shadow-lg shadow-orange-500/20 transition-all active:scale-95">
                                <Link href="/staff/create">
                                    <Plus className="mr-2 h-4 w-4" /> Add Staff
                                </Link>
                            </Button>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.1 }}
                        >
                            <Card className={cn(PREMIUM_ROUNDING, "overflow-hidden border-zinc-200 dark:border-zinc-800 shadow-xl shadow-zinc-200/50 dark:shadow-none bg-white/50 dark:bg-zinc-900/50 backdrop-blur-xl")}>
                                {/* Filter Bar */}
                                <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30 space-y-3">
                                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                                        {/* Search by name */}
                                        <div className="relative flex-1 max-w-sm">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 pointer-events-none" />
                                            <input
                                                type="text"
                                                value={search}
                                                onChange={e => setSearch(e.target.value)}
                                                placeholder="Search by name or email..."
                                                className="w-full pl-10 pr-4 py-2 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs focus:ring-2 focus:ring-orange-500/20 transition-all outline-none"
                                            />
                                        </div>

                                        {/* Role Filter */}
                                        <select
                                            value={roleFilter}
                                            onChange={e => setRoleFilter(e.target.value)}
                                            className="px-3 py-2 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-bold uppercase tracking-wide text-zinc-600 dark:text-zinc-400 focus:ring-2 focus:ring-orange-500/20 transition-all outline-none cursor-pointer"
                                        >
                                            <option value="all">All Roles</option>
                                            {allRoles.map(role => (
                                                <option key={role} value={role}>{role}</option>
                                            ))}
                                        </select>

                                        {/* Status Filter */}
                                        <select
                                            value={statusFilter}
                                            onChange={e => setStatusFilter(e.target.value)}
                                            className="px-3 py-2 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-bold uppercase tracking-wide text-zinc-600 dark:text-zinc-400 focus:ring-2 focus:ring-orange-500/20 transition-all outline-none cursor-pointer"
                                        >
                                            <option value="all">All Status</option>
                                            <option value="active">Active</option>
                                            <option value="inactive">Inactive</option>
                                        </select>

                                        {/* Clear Filters Button */}
                                        <AnimatePresence>
                                            {hasActiveFilters && (
                                                <motion.button
                                                    initial={{ opacity: 0, scale: 0.8 }}
                                                    animate={{ opacity: 1, scale: 1 }}
                                                    exit={{ opacity: 0, scale: 0.8 }}
                                                    onClick={clearFilters}
                                                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black uppercase tracking-wider text-rose-500 border border-rose-200 dark:border-rose-500/20 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 transition-all"
                                                >
                                                    <X className="h-3 w-3" />
                                                    Clear
                                                </motion.button>
                                            )}
                                        </AnimatePresence>

                                        <div className="flex items-center gap-3 ml-auto">
                                            <div className="flex items-center gap-1.5">
                                                <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                                                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 whitespace-nowrap">
                                                    {activeCount} Active
                                                </span>
                                            </div>
                                            {inactiveCount > 0 && (
                                                <div className="flex items-center gap-1.5">
                                                    <div className="h-2 w-2 rounded-full bg-rose-500" />
                                                    <span className="text-[10px] font-bold uppercase tracking-wider text-rose-500 whitespace-nowrap">
                                                        {inactiveCount} Inactive
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Bulk Selection Action Bar */}
                                    <AnimatePresence>
                                        {selectedIds.length > 0 && (
                                            <motion.div
                                                initial={{ opacity: 0, y: -6 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, y: -6 }}
                                                className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-950 text-white border border-zinc-800 shadow-lg"
                                            >
                                                <div className="flex items-center gap-2.5">
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-500/20 text-orange-400 text-[11px] font-black uppercase tracking-wider border border-orange-500/30">
                                                        <CheckSquare className="h-3.5 w-3.5" />
                                                        {selectedIds.length} Selected
                                                    </span>
                                                    <span className="text-xs text-zinc-400 hidden sm:inline">
                                                        Bulk manage login access for selected staff
                                                    </span>
                                                </div>
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        disabled={isUpdatingStatus || !selectedUsers.some(u => u.status === 'active')}
                                                        onClick={() => requestDeactivate(selectedIds)}
                                                        className="h-8 bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-black uppercase tracking-wider rounded-lg gap-1.5"
                                                    >
                                                        <ShieldOff className="h-3.5 w-3.5" />
                                                        Deactivate Login
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        disabled={isUpdatingStatus || !selectedUsers.some(u => u.status !== 'active')}
                                                        onClick={() => submitBulkStatus(selectedIds, 'active')}
                                                        className="h-8 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase tracking-wider rounded-lg gap-1.5"
                                                    >
                                                        <ShieldCheck className="h-3.5 w-3.5" />
                                                        Activate Login
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={() => setSelectedIds([])}
                                                        className="h-8 text-zinc-400 hover:text-white hover:bg-zinc-800 text-[10px] font-black uppercase tracking-wider rounded-lg"
                                                    >
                                                        Clear
                                                    </Button>
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>

                                    {/* Active Filter Chips */}
                                    <AnimatePresence>
                                        {hasActiveFilters && (
                                            <motion.div
                                                initial={{ opacity: 0, height: 0 }}
                                                animate={{ opacity: 1, height: "auto" }}
                                                exit={{ opacity: 0, height: 0 }}
                                                className="flex flex-wrap gap-2 overflow-hidden"
                                            >
                                                {search && (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-orange-100 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 text-[10px] font-black uppercase tracking-widest border border-orange-200 dark:border-orange-500/20">
                                                        Name: "{search}"
                                                        <button onClick={() => setSearch("")} className="hover:text-orange-800"><X className="h-2.5 w-2.5" /></button>
                                                    </span>
                                                )}
                                                {roleFilter !== "all" && (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 text-[10px] font-black uppercase tracking-widest border border-zinc-200 dark:border-zinc-700">
                                                        Role: {roleFilter}
                                                        <button onClick={() => setRoleFilter("all")} className="hover:text-zinc-900 dark:hover:text-white"><X className="h-2.5 w-2.5" /></button>
                                                    </span>
                                                )}
                                                {statusFilter !== "all" && (
                                                    <span className={cn(
                                                        "inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-widest border",
                                                        statusFilter === "active"
                                                            ? "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20"
                                                            : "bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-500/20"
                                                    )}>
                                                        Status: {statusFilter}
                                                        <button onClick={() => setStatusFilter("all")}><X className="h-2.5 w-2.5" /></button>
                                                    </span>
                                                )}
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm text-left">
                                        <thead>
                                            <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/30 dark:bg-zinc-900/30">
                                                <th className="pl-5 pr-2 py-4 w-10">
                                                    <Checkbox
                                                        checked={allFilteredSelected ? true : someFilteredSelected ? "indeterminate" : false}
                                                        onCheckedChange={(checked) => toggleSelectAll(Boolean(checked))}
                                                        disabled={selectableFilteredStaff.length === 0}
                                                        aria-label="Select all staff"
                                                    />
                                                </th>
                                                <th className="px-4 py-4 font-black uppercase tracking-widest text-[10px] text-zinc-400">Name & ID</th>
                                                <th className="px-6 py-4 font-black uppercase tracking-widest text-[10px] text-zinc-400">Contact</th>
                                                <th className="px-6 py-4 font-black uppercase tracking-widest text-[10px] text-zinc-400">Roles & Permissions</th>
                                                <th className="px-6 py-4 font-black uppercase tracking-widest text-[10px] text-zinc-400 text-center">Status</th>
                                                <th className="px-6 py-4 font-black uppercase tracking-widest text-[10px] text-zinc-400">Member Since</th>
                                                <th className="px-6 py-4 font-black uppercase tracking-widest text-[10px] text-zinc-400 text-center">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                                            <AnimatePresence mode="popLayout">
                                                {filteredStaff.length === 0 ? (
                                                    <tr>
                                                        <td colSpan={7} className="px-6 py-16 text-center">
                                                            <div className="flex flex-col items-center gap-3">
                                                                <div className="h-12 w-12 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
                                                                    <Search className="h-5 w-5 text-zinc-400" />
                                                                </div>
                                                                <p className="text-xs font-black uppercase tracking-widest text-zinc-400">No staff found</p>
                                                                <button onClick={clearFilters} className="text-[10px] font-bold text-orange-500 hover:underline uppercase tracking-wider">
                                                                    Clear filters
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ) : (
                                                    filteredStaff.map((user, index) => {
                                                        const protectedRow = isProtectedUser(user);
                                                        const isSelected = selectedIds.includes(user.id);
                                                        return (
                                                        <motion.tr
                                                            key={user.id}
                                                            initial={{ opacity: 0, x: -10 }}
                                                            animate={{ opacity: 1, x: 0 }}
                                                            exit={{ opacity: 0, x: 10 }}
                                                            transition={{ delay: index * 0.04 }}
                                                            className={cn(
                                                                "group transition-colors",
                                                                isSelected
                                                                    ? "bg-orange-50/70 dark:bg-orange-500/10"
                                                                    : "hover:bg-orange-500/[0.02] dark:hover:bg-orange-500/[0.02]"
                                                            )}
                                                        >
                                                            <td className="pl-5 pr-2 py-4 w-10">
                                                                <Checkbox
                                                                    checked={isSelected}
                                                                    disabled={protectedRow}
                                                                    onCheckedChange={(checked) => toggleRow(user.id, Boolean(checked))}
                                                                    aria-label={`Select ${user.name}`}
                                                                />
                                                            </td>
                                                            <td className="px-4 py-4">
                                                                <div className="flex items-center gap-4">
                                                                    
                                                                    <Avatar className="h-10 w-10 border border-zinc-200 dark:border-zinc-800 shadow-sm transition-transform group-hover:scale-105">
                                                                        <AvatarImage src={user.image ? `/storage/${user.image}` : ""} />
                                                                        <AvatarFallback className="bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 font-black text-xs">
                                                                            {user.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                                                                        </AvatarFallback>
                                                                    </Avatar>
                                                                    <div className="flex flex-col">
                                                                        <div className="flex items-center gap-1.5">
                                                                            <span className="font-bold text-zinc-900 dark:text-zinc-100 uppercase tracking-tighter">{user.name}</span>
                                                                            {user.id === currentUserId && (
                                                                                <span className="px-1.5 py-0.5 text-[8px] font-black uppercase tracking-widest rounded bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">
                                                                                    You
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                        <span className="text-[10px] text-zinc-400 font-mono tracking-widest">ID: {user.id.toString().padStart(4, '0')}</span>
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td className="px-6 py-4">
                                                                <div className="flex flex-col gap-0.5">
                                                                    <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400 font-medium">
                                                                        <Mail className="w-3 h-3 opacity-50 font-bold" />
                                                                        {user.email}
                                                                    </div>
                                                                    <div className="flex items-center gap-2 text-[10px] text-zinc-400 font-mono">
                                                                        <Phone className="w-3 h-3 opacity-50" />
                                                                        {user.phone || "---"}
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td className="px-6 py-4">
                                                                <div className="flex flex-wrap gap-1.5">
                                                                    {user.roles.map((role) => (
                                                                        <span key={role.id} className="px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 text-[9px] font-black uppercase tracking-widest text-zinc-600 dark:text-zinc-400 rounded-md border border-zinc-200 dark:border-zinc-700">
                                                                            {role.name}
                                                                        </span>
                                                                    ))}
                                                                    {user.roles.length === 0 && <span className="text-[10px] text-zinc-400 italic font-mono uppercase tracking-widest">Unassigned</span>}
                                                                </div>
                                                            </td>
                                                            <td className="px-6 py-4 text-center">
                                                                <span className={cn(
                                                                    "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.15em]",
                                                                    user.status === 'active'
                                                                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                                                                        : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20"
                                                                )}>
                                                                    <span className={cn("h-1.5 w-1.5 rounded-full animate-pulse", user.status === 'active' ? "bg-emerald-500" : "bg-rose-500")} />
                                                                    {user.status}
                                                                </span>
                                                            </td>
                                                            <td className="px-6 py-4">
                                                                <div className="flex flex-col gap-1">
                                                                    <div className="flex items-center gap-2 text-xs font-bold text-zinc-700 dark:text-zinc-300">
                                                                        <MapPin className="w-3 h-3 text-orange-500" />
                                                                        {user.country || "GLOBAL"}
                                                                    </div>
                                                                    <div className="text-[10px] text-zinc-400 font-mono uppercase tracking-widest">
                                                                        JOINED: {new Date(user.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td className="px-6 py-4">
                                                                <div className="flex items-center justify-center gap-2">
                                                                    <DropdownMenu>
                                                                        <DropdownMenuTrigger asChild>
                                                                            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800">
                                                                                <MoreHorizontal className="h-4 w-4" />
                                                                            </Button>
                                                                        </DropdownMenuTrigger>
                                                                        <DropdownMenuContent align="end" className="w-48 rounded-xl border-zinc-200 dark:border-zinc-800">
                                                                            <DropdownMenuLabel className="text-[10px] uppercase tracking-widest text-zinc-400 p-3">Manage Member</DropdownMenuLabel>
                                                                            <DropdownMenuItem asChild className="rounded-lg m-1 font-bold text-xs uppercase cursor-pointer">
                                                                                <Link href={`/staff/${user.id}`}><Eye className="w-4 h-4" /> View Details</Link>
                                                                            </DropdownMenuItem>
                                                                            <DropdownMenuItem asChild className="rounded-lg m-1 font-bold text-xs uppercase cursor-pointer">
                                                                                <Link href={`/staff/${user.id}/edit`}><Pencil className="w-4 h-4" /> Edit</Link>
                                                                            </DropdownMenuItem>
                                                                            {!protectedRow && (
                                                                                user.status === 'active' ? (
                                                                                    <DropdownMenuItem
                                                                                        className="rounded-lg m-1 font-bold text-xs uppercase cursor-pointer text-amber-600 focus:text-amber-700 focus:bg-amber-50 dark:focus:bg-amber-500/10"
                                                                                        onClick={() => requestDeactivate([user.id])}
                                                                                    >
                                                                                        <ShieldOff className="w-4 h-4" /> Deactivate Login
                                                                                    </DropdownMenuItem>
                                                                                ) : (
                                                                                    <DropdownMenuItem
                                                                                        className="rounded-lg m-1 font-bold text-xs uppercase cursor-pointer text-emerald-600 focus:text-emerald-700 focus:bg-emerald-50 dark:focus:bg-emerald-500/10"
                                                                                        onClick={() => submitBulkStatus([user.id], 'active')}
                                                                                    >
                                                                                        <ShieldCheck className="w-4 h-4" /> Activate Login
                                                                                    </DropdownMenuItem>
                                                                                )
                                                                            )}
                                                                            <DropdownMenuSeparator className="bg-zinc-100 dark:bg-zinc-800" />
                                                                            <DropdownMenuItem
                                                                                className="rounded-lg m-1 font-bold text-xs uppercase cursor-pointer text-rose-600 focus:text-rose-600 focus:bg-rose-50 dark:focus:bg-rose-500/10"
                                                                                onClick={() => handleDelete(user.id)}
                                                                            >
                                                                                <Trash2 className="h-4 w-4" /> Delete Staff
                                                                            </DropdownMenuItem>
                                                                        </DropdownMenuContent>
                                                                    </DropdownMenu>
                                                                </div>
                                                            </td>
                                                        </motion.tr>
                                                        );
                                                    })
                                                )}
                                            </AnimatePresence>
                                        </tbody>
                                    </table>
                                </div>
                                <div className="px-6 py-4 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 flex items-center justify-between">
                                    <div className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400">
                                        Showing {filteredStaff.length} of {staff.length} staff
                                    </div>
                                    <div className="flex gap-1.5">
                                        {[1, 2, 3].map(i => (
                                            <div key={i} className={cn("h-1.5 w-1.5 rounded-full", i === 1 ? "bg-orange-500" : "bg-zinc-300 dark:bg-zinc-700")} />
                                        ))}
                                    </div>
                                </div>
                            </Card>
                        </motion.div>
                    </div>
                </div>

                <Dialog open={confirmDeactivateOpen} onOpenChange={setConfirmDeactivateOpen}>
                    <DialogContent className="sm:max-w-md rounded-2xl border-zinc-200 dark:border-zinc-800">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-black uppercase tracking-tight">
                                <ShieldOff className="h-5 w-5" />
                                Deactivate Login Access?
                            </DialogTitle>
                            <DialogDescription className="text-xs leading-relaxed pt-1">
                                The following {pendingDeactivateUsers.length} staff member{pendingDeactivateUsers.length === 1 ? '' : 's'} will be <strong>immediately logged out</strong> from all active devices and blocked from signing in until reactivated:
                            </DialogDescription>
                        </DialogHeader>

                        <div className="max-h-48 overflow-y-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 divide-y divide-zinc-200/70 dark:divide-zinc-800">
                            {pendingDeactivateUsers.map((u) => (
                                <div key={u.id} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                                    <span className="font-bold text-zinc-900 dark:text-zinc-100 uppercase truncate">{u.name}</span>
                                    <span className="text-[11px] font-mono text-zinc-500 truncate">{u.email}</span>
                                </div>
                            ))}
                        </div>

                        <DialogFooter className="gap-2 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                disabled={isUpdatingStatus}
                                onClick={() => setConfirmDeactivateOpen(false)}
                                className="rounded-xl text-xs font-bold uppercase tracking-wider"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                disabled={isUpdatingStatus}
                                onClick={() => submitBulkStatus(pendingActionIds, 'inactive')}
                                className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black uppercase tracking-wider gap-1.5"
                            >
                                <ShieldOff className="h-4 w-4" />
                                {isUpdatingStatus ? 'Deactivating...' : 'Confirm Deactivate'}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                <style>{`
                    .custom-scrollbar::-webkit-scrollbar { width: 4px; }
                    .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                    .custom-scrollbar::-webkit-scrollbar-thumb { background: #3f3f46; border-radius: 10px; }
                    .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #f97316; }
                `}</style>
            </SidebarInset>
        </SidebarProvider>
    );
}
