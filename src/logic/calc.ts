import {
    BreakdownItem,
    DailyAggregate,
    Entry,
    EvaluatedEntry,
    FxRate,
    LedgerStats,
    PieMode,
    HoldingsSummary,
} from '../types';

interface FxResolveResult {
    rate: number;
    resolvedDate?: string;
}

export function createFxResolver(rates: FxRate[]) {
    const sorted = [...rates].sort((a, b) => a.date.localeCompare(b.date));
    const dates = sorted.map((item) => item.date);
    return (date: string): FxResolveResult => {
        if (sorted.length === 0) {
            return { rate: 0 };
        }
        let low = 0;
        let high = dates.length - 1;
        let idx = -1;
        while (low <= high) {
            const mid = Math.floor((low + high) / 2);
            if (dates[mid] === date) {
                idx = mid;
                break;
            }
            if (dates[mid] < date) {
                idx = mid;
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }
        if (idx === -1) {
            return { rate: 0 };
        }
        return { rate: sorted[idx].usdkrw, resolvedDate: sorted[idx].date };
    };
}

export function evaluateEntries(entries: Entry[], rates: FxRate[]) {
    const resolveFx = createFxResolver(rates);
    const missingFxDates = new Set<string>();
    const evaluations: EvaluatedEntry[] = entries.map((entry) => {
        const fxInfo = resolveFx(entry.date);
        const fxRate = Number.isFinite(fxInfo.rate) ? fxInfo.rate : 0;
        const feeUSD = entry.feeUSD ?? 0;
        const grossIncomeUSD = entry.type === 'income' ? entry.amountUSD : 0;
        const grossExpenseUSD = entry.type === 'expense' ? entry.amountUSD : 0;
        const hasManualKRW = entry.amountKRW !== undefined;
        const safeFxRate = fxRate > 0 ? fxRate : 0;
        const evaluatedKRW = hasManualKRW
            ? entry.amountKRW!
            : Math.max(0, (entry.amountUSD - feeUSD) * safeFxRate);
        if (!hasManualKRW && safeFxRate === 0) {
            missingFxDates.add(entry.date);
        }
        const feeKRW = safeFxRate * feeUSD;
        const grossIncomeKRW =
            entry.type === 'income'
                ? hasManualKRW
                    ? entry.amountKRW! + feeKRW
                    : entry.amountUSD * safeFxRate
                : 0;
        const grossExpenseKRW =
            entry.type === 'expense'
                ? hasManualKRW
                    ? entry.amountKRW!
                    : entry.amountUSD * safeFxRate
                : 0;
        const totalIncomeUSD = grossIncomeUSD;
        const totalExpenseUSD = grossExpenseUSD + feeUSD;
        const totalIncomeKRW = grossIncomeKRW;
        const totalExpenseKRW = grossExpenseKRW + feeKRW;
        const netUSD = totalIncomeUSD - totalExpenseUSD;
        const netKRW = totalIncomeKRW - totalExpenseKRW;
        return {
            entry,
            fxRate: safeFxRate,
            fxResolvedDate: fxInfo.resolvedDate,
            missingFx: !hasManualKRW && safeFxRate === 0,
            evaluatedKRW,
            totalIncomeUSD,
            totalExpenseUSD,
            totalIncomeKRW,
            totalExpenseKRW,
            netUSD,
            netKRW,
            feeUSD,
            feeKRW,
        };
    });
    return {
        evaluations,
        missingFxDates: Array.from(missingFxDates),
    };
}

export function buildDailyAggregates(evaluations: EvaluatedEntry[]): DailyAggregate[] {
    const map = new Map<string, DailyAggregate>();
    evaluations.forEach((item) => {
        const date = item.entry.date;
        const existing = map.get(date) ?? {
            date,
            incomeUSD: 0,
            expenseUSD: 0,
            incomeKRW: 0,
            expenseKRW: 0,
            netUSD: 0,
            netKRW: 0,
        };
        existing.incomeUSD += item.totalIncomeUSD;
        existing.expenseUSD += item.totalExpenseUSD;
        existing.incomeKRW += item.totalIncomeKRW;
        existing.expenseKRW += item.totalExpenseKRW;
        existing.netUSD += item.netUSD;
        existing.netKRW += item.netKRW;
        map.set(date, existing);
    });
    return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
}

export function computeStats(evaluations: EvaluatedEntry[]): LedgerStats {
    const daily = buildDailyAggregates(evaluations);
    const dailyCount = daily.length || 1;
    let totalIncomeUSD = 0;
    let totalExpenseUSD = 0;
    let totalIncomeKRW = 0;
    let totalExpenseKRW = 0;
    let netUSD = 0;
    let netKRW = 0;
    let peakIncomeDate: string | undefined;
    let peakIncomeAmountUSD = 0;
    let peakIncomeAmountKRW = 0;
    let peakExpenseDate: string | undefined;
    let peakExpenseAmountUSD = 0;
    let peakExpenseAmountKRW = 0;

    daily.forEach((day) => {
        totalIncomeUSD += day.incomeUSD;
        totalExpenseUSD += day.expenseUSD;
        totalIncomeKRW += day.incomeKRW;
        totalExpenseKRW += day.expenseKRW;
        netUSD += day.netUSD;
        netKRW += day.netKRW;

        if (day.incomeUSD > peakIncomeAmountUSD) {
            peakIncomeAmountUSD = day.incomeUSD;
            peakIncomeAmountKRW = day.incomeKRW;
            peakIncomeDate = day.date;
        }
        if (day.expenseUSD > peakExpenseAmountUSD) {
            peakExpenseAmountUSD = day.expenseUSD;
            peakExpenseAmountKRW = day.expenseKRW;
            peakExpenseDate = day.date;
        }
    });

    return {
        totalIncomeUSD,
        totalIncomeKRW,
        totalExpenseUSD,
        totalExpenseKRW,
        netUSD,
        netKRW,
        avgDailyIncomeUSD: totalIncomeUSD / dailyCount,
        avgDailyExpenseUSD: totalExpenseUSD / dailyCount,
        avgDailyIncomeKRW: totalIncomeKRW / dailyCount,
        avgDailyExpenseKRW: totalExpenseKRW / dailyCount,
        peakIncomeDate,
        peakIncomeAmountUSD: peakIncomeDate ? peakIncomeAmountUSD : undefined,
        peakIncomeAmountKRW: peakIncomeDate ? peakIncomeAmountKRW : undefined,
        peakExpenseDate,
        peakExpenseAmountUSD: peakExpenseDate ? peakExpenseAmountUSD : undefined,
        peakExpenseAmountKRW: peakExpenseDate ? peakExpenseAmountKRW : undefined,
    };
}

export function buildCumulativeBalance(daily: DailyAggregate[]) {
    const result: { date: string; usd: number; krw: number }[] = [];
    let runningUSD = 0;
    let runningKRW = 0;
    daily.forEach((day) => {
        runningUSD += day.netUSD;
        runningKRW += day.netKRW;
        result.push({ date: day.date, usd: runningUSD, krw: runningKRW });
    });
    return result;
}

export function computeActualHoldings(entries: Entry[]): HoldingsSummary {
    const totals = { usd: 0, krw: 0 };
    const accountMap = new Map<string, { usd: number; krw: number }>();

    entries.forEach((entry) => {
        const currency = entry.baseCurrency ?? 'usd';
        const feeUSD = entry.feeUSD ?? 0;
        const amountUSD = entry.amountUSD ?? 0;
        const amountKRW = entry.amountKRW ?? 0;
        const accountKey =
            entry.account && entry.account.trim() ? entry.account.trim() : 'Unassigned';

        const record = accountMap.get(accountKey) ?? { usd: 0, krw: 0 };

        if (currency === 'usd') {
            if (entry.type === 'income') {
                const delta = amountUSD - feeUSD;
                totals.usd += delta;
                record.usd += delta;
            } else {
                const delta = amountUSD + feeUSD;
                totals.usd -= delta;
                record.usd -= delta;
            }
        } else {
            if (entry.type === 'income') {
                totals.krw += amountKRW;
                record.krw += amountKRW;
            } else {
                totals.krw -= amountKRW;
                record.krw -= amountKRW;
            }
            if (feeUSD > 0) {
                totals.usd -= feeUSD;
                record.usd -= feeUSD;
            }
        }

        accountMap.set(accountKey, record);
    });

    const normalizeUSD = (value: number) => Math.round(value * 100) / 100;
    const normalizeKRW = (value: number) => Math.round(value);

    const accounts = Array.from(accountMap.entries())
        .map(([account, balance]) => ({
            account,
            usd: normalizeUSD(balance.usd),
            krw: normalizeKRW(balance.krw),
        }))
        .filter((balance) => Math.abs(balance.usd) >= 0.01 || Math.abs(balance.krw) >= 1)
        .sort((a, b) => {
            const absA = Math.max(Math.abs(a.usd), Math.abs(a.krw));
            const absB = Math.max(Math.abs(b.usd), Math.abs(b.krw));
            return absB - absA;
        });

    return {
        totals: {
            usd: normalizeUSD(totals.usd),
            krw: normalizeKRW(totals.krw),
        },
        accounts,
    };
}

function ensureLabels(value?: string | string[], fallback = 'Unassigned'): string[] {
    if (Array.isArray(value)) {
        return value.length > 0 ? value : [fallback];
    }
    if (value && value.trim()) {
        return [value];
    }
    return [fallback];
}

export function buildBreakdown(evaluations: EvaluatedEntry[], mode: PieMode): BreakdownItem[] {
    const map = new Map<string, { usd: number; krw: number }>();
    evaluations.forEach((item) => {
        const amountUSD = item.entry.type === 'income' ? item.totalIncomeUSD : item.totalExpenseUSD;
        const amountKRW = item.entry.type === 'income' ? item.totalIncomeKRW : item.totalExpenseKRW;
        const labels =
            mode === 'type'
                ? [item.entry.type]
                : mode === 'account'
                ? ensureLabels(item.entry.account, 'No Account')
                : ensureLabels(item.entry.tags, 'No Tag');
        labels.forEach((label) => {
            const current = map.get(label) ?? { usd: 0, krw: 0 };
            current.usd += Math.abs(amountUSD);
            current.krw += Math.abs(amountKRW);
            map.set(label, current);
        });
    });
    return Array.from(map.entries())
        .map(([label, values]) => ({
            label,
            valueUSD: values.usd,
            valueKRW: values.krw,
        }))
        .sort((a, b) => b.valueUSD - a.valueUSD);
}
