import { Entry, EvaluatedEntry, Period } from '../types';

function toUtcDate(value: string): Date {
    const [year, month, day] = value.split('-').map((part) => parseInt(part, 10));
    return new Date(Date.UTC(year, month - 1, day));
}

function formatUtcDate(date: Date): string {
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

export function getPeriodRange(referenceDate: string, period: Period): { start: string; end: string } {
    if (period === 'day') {
        return { start: referenceDate, end: referenceDate };
    }
    const base = toUtcDate(referenceDate);
    if (period === 'week') {
        const start = new Date(base);
        const day = start.getUTCDay(); // 0 (Sun) - 6 (Sat)
        start.setUTCDate(start.getUTCDate() - day);
        const end = new Date(start);
        end.setUTCDate(start.getUTCDate() + 6);
        return { start: formatUtcDate(start), end: formatUtcDate(end) };
    }
    if (period === 'month') {
        const year = base.getUTCFullYear();
        const month = base.getUTCMonth();
        const start = new Date(Date.UTC(year, month, 1));
        const end = new Date(Date.UTC(year, month + 1, 0));
        return { start: formatUtcDate(start), end: formatUtcDate(end) };
    }
    if (period === 'year') {
        const year = base.getUTCFullYear();
        const start = new Date(Date.UTC(year, 0, 1));
        const end = new Date(Date.UTC(year, 11, 31));
        return { start: formatUtcDate(start), end: formatUtcDate(end) };
    }
    return { start: referenceDate, end: referenceDate };
}

export function filterEntriesByPeriod(entries: Entry[], period: Period, referenceDate: string): Entry[] {
    const { start, end } = getPeriodRange(referenceDate, period);
    if (period === 'day') {
        return entries.filter((entry) => entry.date === referenceDate);
    }
    return entries.filter((entry) => entry.date >= start && entry.date <= end);
}

export function filterEvaluationsByPeriod(
    evaluations: EvaluatedEntry[],
    period: Period,
    referenceDate: string
): EvaluatedEntry[] {
    const { start, end } = getPeriodRange(referenceDate, period);
    if (period === 'day') {
        return evaluations.filter((item) => item.entry.date === referenceDate);
    }
    return evaluations.filter((item) => item.entry.date >= start && item.entry.date <= end);
}

export function formatPeriodRangeLabel(range: { start: string; end: string }): string {
    if (range.start === range.end) {
        return range.start;
    }
    return `${range.start} ~ ${range.end}`;
}
