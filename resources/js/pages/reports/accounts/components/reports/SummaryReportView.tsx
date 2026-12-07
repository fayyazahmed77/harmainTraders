import React, { useMemo, useState } from 'react';
import { Layers, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { formatAmount } from '@/lib/format-utils';

export interface SummaryRow {
    id: number;
    code?: string;
    title: string;
    type_name: string;
    debit: number;
    credit: number;
}

interface SummaryReportViewProps {
    data: SummaryRow[];
    title?: string;
}

export function SummaryReportView({ data, title = "Total Summary" }: SummaryReportViewProps) {
    const [quickSearch, setQuickSearch] = useState('');
    const [sideFilter, setSideFilter] = useState<'all' | 'debit' | 'credit'>('all');

    const filteredData = useMemo(() => {
        if (!data || data.length === 0) return [];
        const q = quickSearch.trim().toLowerCase();
        return data.filter((row) => {
            if (sideFilter === 'debit' && !(Number(row.debit) > 0)) return false;
            if (sideFilter === 'credit' && !(Number(row.credit) > 0)) return false;
            if (!q) return true;
            return (
                row.title?.toLowerCase().includes(q) ||
                (row.code && row.code.toLowerCase().includes(q)) ||
                row.type_name?.toLowerCase().includes(q)
            );
        });
    }, [data, quickSearch, sideFilter]);

    const { totalDebit, totalCredit } = useMemo(() => {
        return filteredData.reduce((acc, row) => ({
            totalDebit: acc.totalDebit + (Number(row.debit) || 0),
            totalCredit: acc.totalCredit + (Number(row.credit) || 0)
        }), { totalDebit: 0, totalCredit: 0 });
    }, [filteredData]);

    if (!data || data.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-20 bg-surface-1/30 rounded-3xl border border-border/50">
                <Layers className="h-10 w-10 text-text-muted/20 mb-4" />
                <h3 className="text-sm font-display font-black text-text-muted uppercase tracking-widest">No Intelligence Data</h3>
            </div>
        );
    }

    const formatNum = (num: number) => {
        if (!num || Math.abs(num) < 0.005) return '';
        return formatAmount(num);
    };

    return (
        <div className="bg-card border border-border shadow-sm rounded-xl overflow-hidden">
            {/* Quick Filter Bar */}
            <div className="px-4 py-3 border-b border-border/60 bg-surface-0/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-sm">
                    <Search className="h-3.5 w-3.5 text-text-muted/60 absolute left-3 top-1/2 -translate-y-1/2" />
                    <Input
                        value={quickSearch}
                        onChange={(e) => setQuickSearch(e.target.value)}
                        placeholder="Quick filter by account, code, or type..."
                        className="h-8 pl-8 text-xs bg-background border-border/60"
                    />
                </div>
                <div className="flex items-center gap-2">
                    <div className="inline-flex rounded-lg border border-border/60 bg-background p-0.5">
                        {([
                            { id: 'all', label: 'All' },
                            { id: 'debit', label: 'DR Only' },
                            { id: 'credit', label: 'CR Only' },
                        ] as const).map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setSideFilter(tab.id)}
                                className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                                    sideFilter === tab.id
                                        ? 'bg-indigo-600 text-white shadow-xs'
                                        : 'text-text-muted hover:text-text-primary'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                    <span className="text-[11px] font-mono font-bold text-text-muted px-2">
                        {filteredData.length} / {data.length}
                    </span>
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-surface-0 border-b-2 border-border/60">
                        <tr>
                            <th className="px-6 py-4 font-display font-black text-xs text-text-muted uppercase tracking-wider w-16 text-center">S.#</th>
                            <th className="px-6 py-4 font-display font-black text-xs text-text-muted uppercase tracking-wider">Description</th>
                            <th className="px-6 py-4 font-display font-black text-xs text-text-muted uppercase tracking-wider">Account Typed</th>
                            <th className="px-6 py-4 font-display font-black text-xs text-text-muted uppercase tracking-wider text-right">Debit</th>
                            <th className="px-6 py-4 font-display font-black text-xs text-text-muted uppercase tracking-wider text-right">Credit</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                        {filteredData.length === 0 ? (
                            <tr>
                                <td colSpan={5} className="px-6 py-10 text-center text-xs font-bold text-text-muted uppercase tracking-widest">
                                    No matching accounts found
                                </td>
                            </tr>
                        ) : (
                            filteredData.map((row, index) => (
                                <tr 
                                    key={row.id} 
                                    className="hover:bg-surface-1/30 transition-colors duration-150 group"
                                >
                                    <td className="px-6 py-3 font-mono-jet text-xs text-text-muted/60 text-center">
                                        {index + 1}
                                    </td>
                                    <td className="px-6 py-3 font-semibold text-text-primary group-hover:text-amber-500 transition-colors">
                                        <div>{row.title}</div>
                                        {row.code && (
                                            <div className="text-[10px] font-mono text-text-muted/60">{row.code}</div>
                                        )}
                                    </td>
                                    <td className="px-6 py-3 font-medium text-text-muted text-xs">
                                        {row.type_name}
                                    </td>
                                    <td className="px-6 py-3 font-mono-jet font-bold text-emerald-600 dark:text-emerald-400 text-right">
                                        {formatNum(row.debit)}
                                    </td>
                                    <td className="px-6 py-3 font-mono-jet font-bold text-rose-600 dark:text-rose-400 text-right">
                                        {formatNum(row.credit)}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                    <tfoot className="bg-surface-0 border-t-2 border-text-primary/10">
                        <tr>
                            <td colSpan={3} className="px-6 py-4 font-display font-black text-sm text-text-primary uppercase tracking-widest text-right">
                                {title}
                            </td>
                            <td className="px-6 py-4 font-mono-jet font-black text-sm text-emerald-600 dark:text-emerald-400 text-right">
                                {Number(totalDebit) > 0 ? formatAmount(totalDebit) : ''}
                            </td>
                            <td className="px-6 py-4 font-mono-jet font-black text-sm text-rose-600 dark:text-rose-400 text-right">
                                {Number(totalCredit) > 0 ? formatAmount(totalCredit) : ''}
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </div>
    );
}
