import React from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { 
    ShoppingCart, 
    Truck, 
    CreditCard, 
    ArrowDownCircle, 
    TrendingUp,
    LucideIcon
} from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, BarChart, Bar } from 'recharts';
import { MaskedAmount, PrivacyEyeButton } from "@/components/AmountPrivacy";

interface DailySummary {
    dailySales: number;
    dailyPurchases: number;
    dailyExpenses: number;
    dailyRecoveries: number;
    dailyProfit: number;
}

interface DailySummaryStripProps {
    dailySummary: DailySummary;
    isVisible?: (key: string) => boolean;
    onToggle?: (key: string) => void;
}

interface StatItem {
    label: string;
    value: number;
    color: string;
    bgColor: string;
    iconColor: string;
    icon: LucideIcon;
    isCurrency: boolean;
    chartType: 'area' | 'bar';
    chartData: { value: number }[];
}

const DailySummaryStrip: React.FC<DailySummaryStripProps> = ({ dailySummary, isVisible, onToggle }) => {
    const stats: StatItem[] = React.useMemo(() => {
        // Generate stable mock data once
        const generateData = (len: number) => Array.from({ length: len }, () => ({ value: Math.floor(Math.random() * 80) + 20 }));
        return [
            {
                label: 'No. of Sales',
                value: dailySummary.dailySales,
                color: '#e07b1a', // orange
                bgColor: 'bg-orange-500/10',
                iconColor: 'text-orange-500',
                icon: ShoppingCart,
                isCurrency: false,
                chartType: 'area',
                chartData: generateData(12)
            },
            {
                label: 'No. of Purchases',
                value: dailySummary.dailyPurchases,
                color: '#4caf7a', // green
                bgColor: 'bg-emerald-500/10',
                iconColor: 'text-emerald-500',
                icon: Truck,
                isCurrency: false,
                chartType: 'bar',
                chartData: generateData(10)
            },
            {
                label: 'Expenses',
                value: dailySummary.dailyExpenses,
                color: '#e05a4a', // red
                bgColor: 'bg-red-500/10',
                iconColor: 'text-red-500',
                icon: CreditCard,
                isCurrency: true,
                chartType: 'area',
                chartData: generateData(12)
            },
            {
                label: 'Today Recoveries',
                value: dailySummary.dailyRecoveries,
                color: '#4a9ede', // blue
                bgColor: 'bg-blue-500/10',
                iconColor: 'text-blue-500',
                icon: ArrowDownCircle,
                isCurrency: true,
                chartType: 'bar',
                chartData: generateData(10)
            },
            {
                label: 'Profit',
                value: dailySummary.dailyProfit,
                color: '#9b7de0', // purple
                bgColor: 'bg-purple-500/10',
                iconColor: 'text-purple-500',
                icon: TrendingUp,
                isCurrency: true,
                chartType: 'area',
                chartData: generateData(12)
            }
        ];
    }, [dailySummary]);

    const formatCurrency = (val: number): string => {
        return new Intl.NumberFormat('en-PK', {
            style: 'currency',
            currency: 'PKR',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
        }).format(val).replace('PKR', 'Rs');
    };

    return (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3 mb-6">
            {stats.map((stat, index) => (
                <Card 
                    key={index} 
                    className={`border-gray-200 dark:border-gray-800 overflow-hidden relative ${
                        index === 4 ? 'col-span-2 sm:col-span-1 lg:col-span-1' : ''
                    }`}
                >
                    <CardContent className="p-2.5 sm:p-3 relative z-10">
                        <div className="flex items-center justify-between">
                            <div className="space-y-0.5 min-w-0 flex-1">
                                <div className="flex items-center gap-1">
                                    <p className="text-[9px] font-black uppercase tracking-widest text-gray-500 dark:text-gray-400 truncate">
                                        {stat.label}
                                    </p>
                                    {stat.isCurrency && onToggle && (
                                        <PrivacyEyeButton
                                            size="xs"
                                            visible={isVisible ? isVisible(`daily-${index}`) : false}
                                            onToggle={() => onToggle(`daily-${index}`)}
                                        />
                                    )}
                                </div>
                                <h3 
                                    className="text-base sm:text-lg font-black leading-none truncate"
                                    style={{ color: stat.color }}
                                >
                                    {stat.isCurrency ? (
                                        <MaskedAmount
                                            visible={isVisible ? isVisible(`daily-${index}`) : true}
                                            mask="Rs ••••"
                                        >
                                            {formatCurrency(stat.value)}
                                        </MaskedAmount>
                                    ) : (
                                        stat.value
                                    )}
                                </h3>
                                <p className="text-[8px] font-bold text-gray-400 dark:text-gray-600 uppercase tracking-tighter">
                                    Today
                                </p>
                            </div>
                            <div className={`p-1.5 ${stat.bgColor} rounded-md shrink-0 ml-2`}>
                                <stat.icon className={`w-4 h-4 ${stat.iconColor}`} />
                            </div>
                        </div>
                    </CardContent>
                    
                    {/* Background Sparkline Chart */}
                    <div className="absolute bottom-0 left-0 right-0 h-7 overflow-hidden pointer-events-none z-0">
                        <ResponsiveContainer width="100%" height="100%">
                            {stat.chartType === 'area' ? (
                                <AreaChart data={stat.chartData} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
                                    <Area 
                                        type="monotone" 
                                        dataKey="value" 
                                        stroke={stat.color} 
                                        fill={stat.color} 
                                        fillOpacity={0.12} 
                                        strokeWidth={1.5} 
                                    />
                                </AreaChart>
                            ) : (
                                <BarChart data={stat.chartData} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
                                    <Bar 
                                        dataKey="value" 
                                        fill={stat.color} 
                                        fillOpacity={0.4} 
                                        radius={[1, 1, 0, 0]} 
                                    />
                                </BarChart>
                            )}
                        </ResponsiveContainer>
                    </div>
                </Card>
            ))}
        </div>
    );
};

export default DailySummaryStrip;
