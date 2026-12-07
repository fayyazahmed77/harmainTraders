import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import DailySummaryStrip from "@/components/Dashboard/DailySummaryStrip"
import FundsPieChart from "@/components/Dashboard/FundsPieChart"
import SalesRecoveriesChart from "@/components/Dashboard/SalesRecoveriesChart"
import { usePagePrivacy, PrivacyEyeButton, MaskedAmount } from "@/components/AmountPrivacy"
import {
    SidebarInset,
    SidebarProvider,
} from "@/components/ui/sidebar"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
    AreaChart,
    Area,
    BarChart,
    Bar,
    LineChart,
    Line,
    ScatterChart,
    Scatter,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
    Cell,
} from 'recharts';
import * as React from "react"
import { route } from "ziggy-js";
import { router, Deferred } from "@inertiajs/react";
import {
    DollarSign,
    ShoppingCart,
    XCircle,
    Users,
    Phone,
    ChevronDown,
    ArrowRight,
    Star,
    ArrowDownLeft,
    ArrowUpRight,
    Wallet,
    Receipt,
    Landmark
} from "lucide-react";

interface DashboardProps {
    dailySummary: {
        dailySales: number;
        dailyPurchases: number;
        dailyExpenses: number;
        dailyRecoveries: number;
        dailyProfit: number;
    };
    stats: {
        totalSalesYear: number;
        totalOrdersYear: number;
        cancelledOrdersYear: number;
        totalCustomers: number;
        totalSalesMonth: number;
        totalOrdersMonth: number;
        cancelledOrdersMonth: number;
        currentMonthName: string;
        totalReceivable?: number;
        totalPayable?: number;
    };
    totalReceivable?: number;
    totalPayable?: number;
    financialPosition?: {
        totalReceivable: number;
        totalPayable: number;
        totalCapital?: number;
        netCustomerReceivable?: number;
        netSupplierPayable?: number;
    };
    orderChartData: { day: string, orders: number }[];
    fundsData: { name: string, value: number, color: string }[];
    salesRecoveries: {
        daily: { label: string, sales: number, recoveries: number }[];
        weekly: { label: string, sales: number, recoveries: number }[];
        monthly: { label: string, sales: number, recoveries: number }[];
        yearly: { label: string, sales: number, recoveries: number }[];
    };
    postDateCheques: any[];
    stockItems: any[];
    stockSummary: any;
    recentCustomers: { id: number, name: string, location: string, rating: number, avatar: string }[];
    recentPurchases: { id: number, city: string, rating: number, address: string, phone: string, invoice: string, amount: number }[];
    recentTransactions: { date: string, paymentVia: string, status: "Success" | "Failed" | "Pending", amount: number, party: string }[];
}

export default function DashboardPage({ dailySummary, stats, totalReceivable, totalPayable, financialPosition, orderChartData, fundsData, salesRecoveries, postDateCheques, stockItems, stockSummary, recentCustomers, recentPurchases, recentTransactions }: DashboardProps) {
    const { allVisible, isVisible, toggleOne, toggleAll } = usePagePrivacy();

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat("en-PK", {
            style: "currency",
            currency: "PKR",
            minimumFractionDigits: 0,
        }).format(amount);
    };

    const formatNumber = (num: number) => {
        return new Intl.NumberFormat("en-US").format(num);
    };

    const statCards = [
        {
            title: `Total Revenue (${stats.currentMonthName || "Month"})`,
            value: formatCurrency(stats.totalSalesMonth),
            isCurrency: true,
            privacyKey: "monthly-revenue",
            icon: DollarSign,
            color: "orange",
            chartData: Array.from({ length: 20 }, (_, i) => ({ value: Math.random() * 100 + 50 })),
            type: "area" as const
        },
        {
            title: `Total Orders (${stats.currentMonthName || "Month"})`,
            value: formatNumber(stats.totalOrdersMonth),
            icon: ShoppingCart,
            color: "orange",
            chartData: Array.from({ length: 12 }, (_, i) => ({ value: Math.random() * 80 + 20 })),
            type: "bar" as const
        },
        {
            title: `Total Returns (${stats.currentMonthName || "Month"})`,
            value: formatNumber(stats.cancelledOrdersMonth),
            icon: XCircle,
            color: "orange",
            chartData: Array.from({ length: 20 }, (_, i) => ({ value: Math.random() * 60 + 30 })),
            type: "area" as const
        },
        {
            title: "Total Customers",
            value: formatNumber(stats.totalCustomers),
            icon: Users,
            color: "orange",
            chartData: Array.from({ length: 12 }, (_, i) => ({ value: Math.random() * 90 + 40 })),
            type: "bar" as const
        },
    ];

    const getStatusColor = (status: string) => {
        switch (status) {
            case "Success": return "bg-blue-100 text-blue-700 hover:bg-blue-100";
            case "Pending": return "bg-amber-100 text-amber-700 hover:bg-amber-100";
            case "Failed": return "bg-red-100 text-red-700 hover:bg-red-100";
            default: return "bg-gray-100 text-gray-700";
        }
    };

    return (
        <SidebarProvider
            style={{
                "--sidebar-width": "calc(var(--spacing) * 72)",
                "--header-height": "calc(var(--spacing) * 12)",
            } as React.CSSProperties}
        >
            <AppSidebar variant="inset" />
            <SidebarInset>
                <SiteHeader />
                <div className="flex flex-1 flex-col p-3 sm:p-4 md:p-6 space-y-4 sm:space-y-6 bg-gray-50 dark:bg-gray-950 min-w-0">

                    {/* Privacy Controls Bar */}
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
                            Executive Overview
                        </span>
                        <PrivacyEyeButton
                            variant="pill"
                            visible={allVisible}
                            onToggle={toggleAll}
                            showLabel="Show All Amounts"
                            hideLabel="Hide All Amounts"
                        />
                    </div>

                    {/* Daily Summary Strip */}
                    <DailySummaryStrip dailySummary={dailySummary} isVisible={isVisible} onToggle={toggleOne} />

                    {/* Financial Position: Total Receivable, Total Payable & Total Capital */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
                        {/* Total Receivable Card */}
                        <Card className="relative overflow-hidden border-emerald-200/80 dark:border-emerald-900/40 bg-gradient-to-br from-emerald-500/10 via-white to-white dark:from-emerald-950/25 dark:via-zinc-900 dark:to-zinc-900 shadow-sm hover:shadow-md transition-all group">
                            <div className="absolute top-0 right-0 w-36 h-36 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none group-hover:scale-125 transition-transform" />
                            <CardContent className="p-4 sm:p-5 relative z-10">
                                <div className="flex items-start justify-between">
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shadow-sm shadow-emerald-500/50" />
                                            <p className="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                                                Total Receivable
                                            </p>
                                            <PrivacyEyeButton
                                                size="xs"
                                                visible={isVisible("receivable")}
                                                onToggle={() => toggleOne("receivable")}
                                            />
                                        </div>
                                        <Deferred data="financialPosition" fallback={
                                            <div className="h-9 flex items-center mt-1">
                                                <div className="h-7 w-36 bg-emerald-100/60 dark:bg-emerald-950/40 rounded animate-pulse" />
                                            </div>
                                        }>
                                            <h3 className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight mt-1 truncate">
                                                <MaskedAmount visible={isVisible("receivable")} mask="Rs ••••••">
                                                    {formatCurrency(financialPosition?.totalReceivable ?? stats.totalReceivable ?? totalReceivable ?? 0)}
                                                </MaskedAmount>
                                            </h3>
                                        </Deferred>
                                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 font-medium">
                                            Net customer balance to be collected
                                        </p>
                                    </div>
                                    <div className="p-3 bg-emerald-500/10 dark:bg-emerald-500/20 rounded-2xl text-emerald-600 dark:text-emerald-400 shrink-0 ml-3">
                                        <ArrowDownLeft className="w-6 h-6" />
                                    </div>
                                </div>
                                <div className="mt-4 pt-3 border-t border-emerald-100 dark:border-emerald-900/30 flex items-center justify-between">
                                    <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                                        <Wallet className="w-3.5 h-3.5" /> Customer Ledger Inflow
                                    </span>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => router.get('/reports/accounts/ledger?report=receivable&type=3')}
                                        className="text-xs font-bold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 hover:bg-emerald-500/10 h-7 px-2.5 rounded-lg"
                                    >
                                        View Report <ArrowRight className="w-3 h-3 ml-1" />
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Total Payable Card */}
                        <Card className="relative overflow-hidden border-rose-200/80 dark:border-rose-900/40 bg-gradient-to-br from-rose-500/10 via-white to-white dark:from-rose-950/25 dark:via-zinc-900 dark:to-zinc-900 shadow-sm hover:shadow-md transition-all group">
                            <div className="absolute top-0 right-0 w-36 h-36 bg-rose-500/10 rounded-full blur-3xl pointer-events-none group-hover:scale-125 transition-transform" />
                            <CardContent className="p-4 sm:p-5 relative z-10">
                                <div className="flex items-start justify-between">
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse shadow-sm shadow-rose-500/50" />
                                            <p className="text-xs font-black uppercase tracking-wider text-rose-700 dark:text-rose-400">
                                                Total Payable
                                            </p>
                                            <PrivacyEyeButton
                                                size="xs"
                                                visible={isVisible("payable")}
                                                onToggle={() => toggleOne("payable")}
                                            />
                                        </div>
                                        <Deferred data="financialPosition" fallback={
                                            <div className="h-9 flex items-center mt-1">
                                                <div className="h-7 w-36 bg-rose-100/60 dark:bg-rose-950/40 rounded animate-pulse" />
                                            </div>
                                        }>
                                            <h3 className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight mt-1 truncate">
                                                <MaskedAmount visible={isVisible("payable")} mask="Rs ••••••">
                                                    {formatCurrency(financialPosition?.totalPayable ?? stats.totalPayable ?? totalPayable ?? 0)}
                                                </MaskedAmount>
                                            </h3>
                                        </Deferred>
                                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 font-medium">
                                            Net supplier balance to be paid
                                        </p>
                                    </div>
                                    <div className="p-3 bg-rose-500/10 dark:bg-rose-500/20 rounded-2xl text-rose-600 dark:text-rose-400 shrink-0 ml-3">
                                        <ArrowUpRight className="w-6 h-6" />
                                    </div>
                                </div>
                                <div className="mt-4 pt-3 border-t border-rose-100 dark:border-rose-900/30 flex items-center justify-between">
                                    <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
                                        <Receipt className="w-3.5 h-3.5" /> Supplier Ledger Outflow
                                    </span>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => router.get('/reports/accounts/ledger?report=payable&type=6')}
                                        className="text-xs font-bold text-rose-700 hover:text-rose-800 dark:text-rose-400 hover:bg-rose-500/10 h-7 px-2.5 rounded-lg"
                                    >
                                        View Report <ArrowRight className="w-3 h-3 ml-1" />
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Total Capital / Equity Card */}
                        <Card className="relative overflow-hidden border-blue-200/80 dark:border-blue-900/40 bg-gradient-to-br from-blue-500/10 via-white to-white dark:from-blue-950/25 dark:via-zinc-900 dark:to-zinc-900 shadow-sm hover:shadow-md transition-all group">
                            <div className="absolute top-0 right-0 w-36 h-36 bg-blue-500/10 rounded-full blur-3xl pointer-events-none group-hover:scale-125 transition-transform" />
                            <CardContent className="p-4 sm:p-5 relative z-10">
                                <div className="flex items-start justify-between">
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse shadow-sm shadow-blue-500/50" />
                                            <p className="text-xs font-black uppercase tracking-wider text-blue-700 dark:text-blue-400">
                                                Total Capital (Equity)
                                            </p>
                                            <PrivacyEyeButton
                                                size="xs"
                                                visible={isVisible("capital")}
                                                onToggle={() => toggleOne("capital")}
                                            />
                                        </div>
                                        <Deferred data="financialPosition" fallback={
                                            <div className="h-9 flex items-center mt-1">
                                                <div className="h-7 w-36 bg-blue-100/60 dark:bg-blue-950/40 rounded animate-pulse" />
                                            </div>
                                        }>
                                            <h3 className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight mt-1 truncate">
                                                <MaskedAmount visible={isVisible("capital")} mask="Rs ••••••">
                                                    {formatCurrency(financialPosition?.totalCapital ?? 0)}
                                                </MaskedAmount>
                                            </h3>
                                        </Deferred>
                                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 font-medium">
                                            Total partner & owner capital invested
                                        </p>
                                    </div>
                                    <div className="p-3 bg-blue-500/10 dark:bg-blue-500/20 rounded-2xl text-blue-600 dark:text-blue-400 shrink-0 ml-3">
                                        <Landmark className="w-6 h-6" />
                                    </div>
                                </div>
                                <div className="mt-4 pt-3 border-t border-blue-100 dark:border-blue-900/30 flex items-center justify-between">
                                    <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 flex items-center gap-1.5">
                                        <Landmark className="w-3.5 h-3.5" /> Partner Equity Reserves
                                    </span>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => router.get('/reports/accounts/ledger?report=summary&type=9')}
                                        className="text-xs font-bold text-blue-700 hover:text-blue-800 dark:text-blue-400 hover:bg-blue-500/10 h-7 px-2.5 rounded-lg"
                                    >
                                        View Details <ArrowRight className="w-3 h-3 ml-1" />
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Top Stat Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                        {statCards.map((card, index) => (
                            <Card key={index} className="relative overflow-hidden border-gray-200 p-0 dark:border-gray-800">
                                <CardContent className="p-4 sm:p-6">
                                    <div className="flex items-start justify-between mb-4">
                                        <div className="min-w-0 flex-1 mr-2">
                                            <div className="flex items-center gap-1.5">
                                                <p className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400 truncate">{card.title}</p>
                                                {"isCurrency" in card && card.isCurrency && card.privacyKey && (
                                                    <PrivacyEyeButton
                                                        size="xs"
                                                        visible={isVisible(card.privacyKey)}
                                                        onToggle={() => toggleOne(card.privacyKey!)}
                                                    />
                                                )}
                                            </div>
                                            <h3 className="text-xl sm:text-2xl font-bold text-sidebar-primary mt-1 truncate">
                                                {"isCurrency" in card && card.isCurrency && card.privacyKey ? (
                                                    <MaskedAmount visible={isVisible(card.privacyKey)} mask="Rs ••••••">
                                                        {card.value}
                                                    </MaskedAmount>
                                                ) : (
                                                    card.value
                                                )}
                                            </h3>
                                        </div>
                                        <div className="p-2 bg-sidebar-primary/10 rounded-lg shrink-0">
                                            <card.icon className="w-5 h-5 text-sidebar-primary" />
                                        </div>
                                    </div>
                                    <div className="h-16 -mx-4 sm:-mx-6 -mb-4 sm:-mb-6">
                                        <ResponsiveContainer width="100%" height="100%">
                                            {card.type === "area" ? (
                                                <AreaChart data={card.chartData}>
                                                    <Area type="monotone" dataKey="value" stroke="#ea580c" fill="#ea580c" fillOpacity={0.2} strokeWidth={2} />
                                                </AreaChart>
                                            ) : (
                                                <BarChart data={card.chartData}>
                                                    <Bar dataKey="value" fill="#ea580c" radius={[2, 2, 0, 0]} />
                                                </BarChart>
                                            )}
                                        </ResponsiveContainer>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>

                    {/* Main Content Row */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">

                        {/* Order Chart */}
                        <Card className="lg:col-span-2 border-gray-200 dark:border-gray-800">
                            <CardHeader className="pb-3">
                                <div className="flex items-center justify-between">
                                    <CardTitle className="text-sm sm:text-base font-semibold">Weekly Sales Volume</CardTitle>
                                    <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => router.get(route('sale.index'))}>
                                        WEEKLY <ChevronDown className="w-3 h-3 ml-1" />
                                    </Button>
                                </div>
                                <p className="text-xs text-sidebar-primary mt-1 sm:mt-2">Sales activity for the last 7 days</p>
                            </CardHeader>
                            <CardContent>
                                <div className="h-56 sm:h-64">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={orderChartData} margin={{ top: 20, right: 10, bottom: 5, left: -25 }}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                                            <XAxis dataKey="day" tick={{ fontSize: 10 }} />
                                            <YAxis tick={{ fontSize: 9 }} width={30} />
                                            <Tooltip />
                                            <Bar dataKey="orders" fill="#f97316" radius={[4, 4, 0, 0]} label={{ position: 'top', fontSize: 10 }} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Available Funds */}
                        <FundsPieChart
                            fundsData={fundsData}
                            visible={isVisible("funds")}
                            onToggle={() => toggleOne("funds")}
                        />
                    </div>
                    
                    {/* Full-width Tabbed Section */}
                    <div className="grid grid-cols-1 gap-4">
                        <SalesRecoveriesChart 
                            salesRecoveries={salesRecoveries} 
                            postDateCheques={postDateCheques}
                            stockItems={stockItems}
                            stockSummary={stockSummary}
                        />
                    </div>

                    {/* Bottom Row - Data Tables */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

                        {/* Recent Customers */}
                        <Card className="border-gray-200 dark:border-gray-800">
                            <CardHeader className="pb-3">
                                <div className="flex items-center justify-between">
                                    <CardTitle className="text-base font-semibold">Recent Customers</CardTitle>
                                    <Button variant="link" className="text-xs text-blue-600 hover:text-blue-700 p-0 h-auto" onClick={() => router.get(route('account.index'))}>
                                        VIEW ALL <ArrowRight className="w-3 h-3 ml-1" />
                                    </Button>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {recentCustomers.length > 0 ? recentCustomers.map(user => (
                                    <div key={user.id} className="flex items-center justify-between group cursor-default">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-sidebar-primary/10 flex items-center justify-center text-sidebar-primary font-bold text-sm group-hover:bg-sidebar-primary group-hover:text-white transition-colors capitalize">
                                                {user.avatar}
                                            </div>
                                            <div>
                                                <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate max-w-[120px]" title={user.name}>{user.name}</p>
                                                <p className="text-[10px] text-gray-500">City: {user.location}</p>
                                                <div className="flex items-center gap-1 mt-0.5">
                                                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                                    <span className="text-[10px] font-medium text-gray-700">Verified</span>
                                                </div>
                                            </div>
                                        </div>
                                        <Button size="sm" className="bg-sidebar-primary hover:bg-sidebar-primary/90 text-white h-7 text-xs px-3" onClick={() => router.get(route('account.edit', user.id))}>
                                            Details
                                        </Button>
                                    </div>
                                )) : (
                                    <div className="text-center py-4 text-gray-400 text-xs text-muted-foreground italic">No recent customers</div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Recent Purchases */}
                        <Card className="border-gray-200 dark:border-gray-800">
                            <CardHeader className="pb-3">
                                <div className="flex items-center justify-between">
                                    <CardTitle className="text-base font-semibold">Recent Purchases</CardTitle>
                                    <Button variant="link" className="text-xs text-blue-600 hover:text-blue-700 p-0 h-auto" onClick={() => router.get(route('purchase.index'))}>
                                        VIEW ALL <ArrowRight className="w-3 h-3 ml-1" />
                                    </Button>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {recentPurchases.length > 0 ? recentPurchases.map(purchase => (
                                    <div key={purchase.id} className="border-b border-gray-100 dark:border-gray-800 last:border-0 pb-3 last:pb-0 hover:bg-gray-50/50 rounded-lg p-1 transition-colors">
                                        <div className="flex items-center justify-between mb-1">
                                            <h4 className="text-sm font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                                                {purchase.city}
                                                <Badge variant="outline" className="text-[8px] h-4 px-1">{purchase.invoice}</Badge>
                                            </h4>
                                            <span className="text-xs font-bold text-orange-600">{formatCurrency(purchase.amount)}</span>
                                        </div>
                                        <div className="space-y-1">
                                            <div className="flex items-start gap-2 text-[10px] text-gray-500">
                                                <span className="text-gray-400">📍</span>
                                                <span className="truncate">{purchase.address}</span>
                                            </div>
                                            <div className="flex items-center gap-2 text-[10px] text-sidebar-primary">
                                                <Phone className="w-3 h-3" />
                                                <span className="font-medium">{purchase.phone}</span>
                                            </div>
                                        </div>
                                    </div>
                                )) : (
                                    <div className="text-center py-4 text-gray-400 text-xs italic">No recent purchases</div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Recent Transactions */}
                        <Card className="border-gray-200 dark:border-gray-800">
                            <CardHeader className="pb-3">
                                <div className="flex items-center justify-between">
                                    <CardTitle className="text-base font-semibold">Recent Transactions</CardTitle>
                                    <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => router.get(route('payments.index'))}>
                                        LATEST <ChevronDown className="w-3 h-3 ml-1" />
                                    </Button>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-2">
                                    <div className="grid grid-cols-4 gap-2 text-[10px] font-bold text-gray-500 pb-2 border-b border-gray-100 uppercase tracking-tighter">
                                        <div>Date</div>
                                        <div>Party</div>
                                        <div>Status</div>
                                        <div className="text-right">Amount</div>
                                    </div>
                                    {recentTransactions.length > 0 ? recentTransactions.map((item, index) => (
                                        <div key={index} className="grid grid-cols-4 gap-2 text-[10px] items-center py-1.5 border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors">
                                            <div className="text-gray-600 font-medium">{item.date}</div>
                                            <div className="text-gray-800 font-bold truncate" title={item.party}>{item.party}</div>
                                            <div>
                                                <Badge className={`text-[8px] h-4 px-1.5 font-bold uppercase shadow-none ring-0 ${getStatusColor(item.status)}`}>
                                                    {item.status}
                                                </Badge>
                                            </div>
                                            <div className="text-right font-bold text-gray-900">{formatNumber(item.amount)}</div>
                                        </div>
                                    )) : (
                                        <div className="text-center py-4 text-gray-400 text-xs italic">No recent transactions</div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                </div>
            </SidebarInset>
        </SidebarProvider>
    )
}
