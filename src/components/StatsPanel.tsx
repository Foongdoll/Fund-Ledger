import React, { useMemo } from 'react';
import { LedgerStats, Period } from '../types';

interface StatsPanelProps {
    stats: LedgerStats;
    period: Period;
    rangeLabel: string;
    onPeriodChange: (period: Period) => void;
    cashUSD: number;
    cashKRW: number;
    investedUSD: number;
    investedKRW: number;
}

const formatterUSD = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
});

const formatterKRW = new Intl.NumberFormat('ko-KR', {
    style: 'currency',
    currency: 'KRW',
    maximumFractionDigits: 0,
});

const periodOptions: Array<{ value: Period; label: string }> = [
    { value: 'day', label: '일간' },
    { value: 'week', label: '주간' },
    { value: 'month', label: '월간' },
    { value: 'year', label: '연간' },
];

const buttonBase: React.CSSProperties = {
    borderRadius: 999,
    border: '1px solid #1f2937',
    background: 'rgba(15,23,42,0.6)',
    color: '#e5e7eb',
    padding: '6px 14px',
    cursor: 'pointer',
    fontSize: 12,
    fontWeight: 600,
};

const StatsPanel: React.FC<StatsPanelProps> = ({
    stats,
    period,
    rangeLabel,
    onPeriodChange,
    cashUSD,
    cashKRW,
    investedUSD,
    investedKRW,
}) => {
    const summaryItems = useMemo(
        () => [
            {
                label: '총 이익',
                usd: stats.totalIncomeUSD,
                krw: stats.totalIncomeKRW,
            },
            {
                label: '총 손실',
                usd: stats.totalExpenseUSD,
                krw: stats.totalExpenseKRW,
            },
            {
                label: '순손익',
                usd: stats.netUSD,
                krw: stats.netKRW,
            },
            {
                label: '평균 일간 이익',
                usd: stats.avgDailyIncomeUSD,
                krw: stats.avgDailyIncomeKRW,
            },
            {
                label: '평균 일간 손실',
                usd: stats.avgDailyExpenseUSD,
                krw: stats.avgDailyExpenseKRW,
            },
            {
                label: '현금 잔액',
                usd: cashUSD,
                krw: cashKRW,
            },
            {
                label: '투자 운용 중',
                usd: investedUSD,
                krw: investedKRW,
            },
        ],
        [
            stats.totalIncomeUSD,
            stats.totalIncomeKRW,
            stats.totalExpenseUSD,
            stats.totalExpenseKRW,
            stats.netUSD,
            stats.netKRW,
            stats.avgDailyIncomeUSD,
            stats.avgDailyIncomeKRW,
            stats.avgDailyExpenseUSD,
            stats.avgDailyExpenseKRW,
            cashUSD,
            cashKRW,
            investedUSD,
            investedKRW,
        ]
    );

    const valueColor = (value: number) => {
        if (value > 0) {
            return '#34d399';
        }
        if (value < 0) {
            return '#f87171';
        }
        return '#e5e7eb';
    };

    return (
        <div>
            <div
                style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    marginBottom: 16,
                }}
            >
                <div>
                    <div style={{ fontWeight: 600, fontSize: 16 }}>요약 지표</div>
                    <div style={{ fontSize: 12, opacity: 0.7, marginTop: 2 }}>{rangeLabel}</div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                    {periodOptions.map((option) => (
                        <button
                            key={option.value}
                            type="button"
                            onClick={() => onPeriodChange(option.value)}
                            style={{
                                ...buttonBase,
                                background:
                                    period === option.value ? '#2563eb' : buttonBase.background,
                                border:
                                    period === option.value ? '1px solid #60a5fa' : buttonBase.border,
                            }}
                        >
                            {option.label}
                        </button>
                    ))}
                </div>
            </div>
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: 12,
                }}
            >
                {summaryItems.map((item) => (
                    <div
                        key={item.label}
                        style={{
                            padding: 12,
                            borderRadius: 10,
                            border: '1px solid rgba(96,165,250,0.2)',
                            background: 'rgba(30,41,59,0.6)',
                        }}
                    >
                        <div style={{ fontSize: 13, opacity: 0.8 }}>{item.label}</div>
                        <div
                            style={{
                                fontWeight: 600,
                                marginTop: 4,
                                color: valueColor(item.usd),
                            }}
                        >
                            {formatterUSD.format(item.usd)}
                        </div>
                        <div
                            style={{
                                fontSize: 13,
                                opacity: 0.8,
                                color: valueColor(item.krw),
                            }}
                        >
                            {formatterKRW.format(item.krw)}
                        </div>
                    </div>
                ))}
            </div>
            <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
                <div
                    style={{
                        flex: 1,
                        padding: 12,
                        borderRadius: 10,
                        border: '1px solid rgba(34,197,94,0.3)',
                        background: 'rgba(22,101,52,0.25)',
                    }}
                >
                    <div style={{ fontSize: 13, opacity: 0.8 }}>최대 이익일</div>
                    {stats.peakIncomeDate ? (
                        <>
                            <div style={{ fontWeight: 600, marginTop: 4 }}>
                                {stats.peakIncomeDate}
                            </div>
                            <div style={{ fontSize: 13, opacity: 0.8, marginTop: 4 }}>
                                {formatterUSD.format(stats.peakIncomeAmountUSD ?? 0)} /{' '}
                                {formatterKRW.format(stats.peakIncomeAmountKRW ?? 0)}
                            </div>
                        </>
                    ) : (
                        <div style={{ marginTop: 4, opacity: 0.6 }}>기록 없음</div>
                    )}
                </div>
                <div
                    style={{
                        flex: 1,
                        padding: 12,
                        borderRadius: 10,
                        border: '1px solid rgba(248,113,113,0.3)',
                        background: 'rgba(127,29,29,0.25)',
                    }}
                >
                    <div style={{ fontSize: 13, opacity: 0.8 }}>최대 손실일</div>
                    {stats.peakExpenseDate ? (
                        <>
                            <div style={{ fontWeight: 600, marginTop: 4 }}>
                                {stats.peakExpenseDate}
                            </div>
                            <div style={{ fontSize: 13, opacity: 0.8, marginTop: 4 }}>
                                {formatterUSD.format(stats.peakExpenseAmountUSD ?? 0)} /{' '}
                                {formatterKRW.format(stats.peakExpenseAmountKRW ?? 0)}
                            </div>
                        </>
                    ) : (
                        <div style={{ marginTop: 4, opacity: 0.6 }}>기록 없음</div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default StatsPanel;
