import React, { useMemo } from 'react';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    PointElement,
    LineElement,
    ArcElement,
    Tooltip,
    Legend,
    Filler,
} from 'chart.js';
import { Bar, Line, Pie } from 'react-chartjs-2';
import { BreakdownItem, CurrencyMode, DailyAggregate, PieMode } from '../types';

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    PointElement,
    LineElement,
    ArcElement,
    Tooltip,
    Legend,
    Filler
);

interface ChartsProps {
    currencyMode: CurrencyMode;
    onCurrencyModeChange: (mode: CurrencyMode) => void;
    pieMode: PieMode;
    onPieModeChange: (mode: PieMode) => void;
    dailyAggregates: DailyAggregate[];
    cumulative: { date: string; usd: number; krw: number }[];
    breakdown: BreakdownItem[];
}

const toggleButtonStyle: React.CSSProperties = {
    borderRadius: 999,
    border: '1px solid #1f2937',
    padding: '6px 14px',
    background: 'rgba(15,23,42,0.6)',
    color: '#e5e7eb',
    cursor: 'pointer',
    fontSize: 13,
    fontWeight: 600,
};

const Charts: React.FC<ChartsProps> = ({
    currencyMode,
    onCurrencyModeChange,
    pieMode,
    onPieModeChange,
    dailyAggregates,
    cumulative,
    breakdown,
}) => {
    const barData = useMemo(() => {
        const labels = dailyAggregates.map((item) => item.date);
        const incomes =
            currencyMode === 'usd'
                ? dailyAggregates.map((item) => item.incomeUSD)
                : dailyAggregates.map((item) => item.incomeKRW);
        const expenses =
            currencyMode === 'usd'
                ? dailyAggregates.map((item) => item.expenseUSD)
                : dailyAggregates.map((item) => item.expenseKRW);
        return {
            labels,
            datasets: [
                {
                    label: '이익',
                    data: incomes,
                    backgroundColor: 'rgba(34,197,94,0.6)',
                    borderRadius: 6,
                },
                {
                    label: '손실',
                    data: expenses,
                    backgroundColor: 'rgba(248,113,113,0.6)',
                    borderRadius: 6,
                },
            ],
        };
    }, [dailyAggregates, currencyMode]);

    const lineData = useMemo(() => {
        const labels = cumulative.map((item) => item.date);
        const values =
            currencyMode === 'usd'
                ? cumulative.map((item) => item.usd)
                : cumulative.map((item) => item.krw);
        return {
            labels,
            datasets: [
                {
                    label: '누적 잔액',
                    data: values,
                    borderColor: '#60a5fa',
                    backgroundColor: 'rgba(96,165,250,0.25)',
                    tension: 0.2,
                    fill: true,
                    pointRadius: 3,
                },
            ],
        };
    }, [cumulative, currencyMode]);

    const pieData = useMemo(() => {
        const labels = breakdown.map((item) => item.label);
        const values =
            currencyMode === 'usd'
                ? breakdown.map((item) => item.valueUSD)
                : breakdown.map((item) => item.valueKRW);
        const palette = [
            '#2563eb',
            '#0ea5e9',
            '#14b8a6',
            '#f97316',
            '#facc15',
            '#f472b6',
            '#a855f7',
            '#4ade80',
        ];
        const colors = labels.map((_, index) => palette[index % palette.length]);
        return {
            labels,
            datasets: [
                {
                    data: values,
                    backgroundColor: colors,
                    borderWidth: 0,
                },
            ],
        };
    }, [breakdown, currencyMode]);

    return (
        <div>
            <div
                style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 12,
                }}
            >
                <div style={{ fontWeight: 600, fontSize: 16 }}>차트</div>
                <div style={{ display: 'flex', gap: 8 }}>
                    {(['usd', 'krw'] as CurrencyMode[]).map((mode) => (
                        <button
                            key={mode}
                            type="button"
                            onClick={() => onCurrencyModeChange(mode)}
                            style={{
                                ...toggleButtonStyle,
                                background: currencyMode === mode ? '#2563eb' : toggleButtonStyle.background,
                                border:
                                    currencyMode === mode ? '1px solid #60a5fa' : toggleButtonStyle.border,
                            }}
                        >
                            {mode.toUpperCase()}
                        </button>
                    ))}
                </div>
            </div>
            <div style={{ height: 220, marginBottom: 16, background: 'rgba(15,23,42,0.4)', borderRadius: 12, padding: 12 }}>
                <Bar
                    data={barData}
                    options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: {
                                labels: { color: '#e5e7eb' },
                            },
                        },
                        scales: {
                            x: {
                                ticks: { color: '#94a3b8' },
                                grid: { display: false },
                            },
                            y: {
                                ticks: { color: '#94a3b8' },
                                grid: { color: 'rgba(148,163,184,0.2)' },
                            },
                        },
                    }}
                />
            </div>
            <div style={{ height: 220, marginBottom: 16, background: 'rgba(15,23,42,0.4)', borderRadius: 12, padding: 12 }}>
                <Line
                    data={lineData}
                    options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: {
                                labels: { color: '#e5e7eb' },
                            },
                        },
                        scales: {
                            x: {
                                ticks: { color: '#94a3b8' },
                                grid: { color: 'rgba(148,163,184,0.1)' },
                            },
                            y: {
                                ticks: { color: '#94a3b8' },
                                grid: { color: 'rgba(148,163,184,0.2)' },
                            },
                        },
                    }}
                />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ fontWeight: 600 }}>비중 분석</div>
                <div style={{ display: 'flex', gap: 8 }}>
                    {(['type', 'account', 'tags'] as PieMode[]).map((mode) => (
                        <button
                            key={mode}
                            type="button"
                            onClick={() => onPieModeChange(mode)}
                            style={{
                                ...toggleButtonStyle,
                                background: pieMode === mode ? '#f97316' : toggleButtonStyle.background,
                                border:
                                    pieMode === mode ? '1px solid #fb923c' : toggleButtonStyle.border,
                            }}
                        >
                            {mode === 'type' ? '유형' : mode === 'account' ? '계좌' : '태그'}
                        </button>
                    ))}
                </div>
            </div>
            <div style={{ height: 220, background: 'rgba(15,23,42,0.4)', borderRadius: 12, padding: 12 }}>
                {breakdown.length === 0 ? (
                    <div style={{ textAlign: 'center', paddingTop: 60, opacity: 0.6 }}>
                        데이터가 부족하여 차트를 표시할 수 없습니다.
                    </div>
                ) : (
                    <Pie
                        data={pieData}
                        options={{
                            responsive: true,
                            maintainAspectRatio: false,
                            plugins: {
                                legend: {
                                    position: 'bottom',
                                    labels: { color: '#e5e7eb' },
                                },
                            },
                        }}
                    />
                )}
            </div>
        </div>
    );
};

export default Charts;
