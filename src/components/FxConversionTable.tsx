import React, { useMemo } from 'react';
import { Entry, EntryCurrency } from '../types';

interface FxConversionTableProps {
    entries: Entry[];
    onDelete: (entryIds: string[]) => Promise<boolean> | boolean;
}

interface FxConversionRecord {
    id: string;
    date: string;
    sourceCurrency?: EntryCurrency;
    sourceAmount?: number;
    targetCurrency?: EntryCurrency;
    targetAmount?: number;
    rate?: number;
    memo?: string;
    entryIds: string[];
    incomplete?: boolean;
}

const formatUSD = (value?: number) =>
    value === undefined
        ? '-'
        : new Intl.NumberFormat('en-US', {
              style: 'currency',
              currency: 'USD',
              maximumFractionDigits: 2,
          }).format(value);

const formatKRW = (value?: number) =>
    value === undefined
        ? '-'
        : new Intl.NumberFormat('ko-KR', {
              style: 'currency',
              currency: 'KRW',
              maximumFractionDigits: 0,
          }).format(value);

function resolveAmount(entry: Entry | undefined): number | undefined {
    if (!entry) {
        return undefined;
    }
    if (entry.baseCurrency === 'krw') {
        return entry.amountKRW;
    }
    return entry.amountUSD;
}

function buildRecordFromSingle(entry: Entry): FxConversionRecord {
    const currency =
        entry.baseCurrency ??
        (entry.type === 'expense' ? ('usd' as EntryCurrency) : ('krw' as EntryCurrency));
    return {
        id: entry.fxConversionGroupId ?? `single:${entry.id}`,
        date: entry.date,
        sourceCurrency: currency,
        sourceAmount: resolveAmount(entry),
        targetCurrency: undefined,
        targetAmount: undefined,
        rate: entry.fxRateApplied,
        memo: entry.memo,
        entryIds: [entry.id],
        incomplete: true,
    };
}

const FxConversionTable: React.FC<FxConversionTableProps> = ({ entries, onDelete }) => {
    const records = useMemo<FxConversionRecord[]>(() => {
        const grouped = new Map<
            string,
            {
                source?: Entry;
                target?: Entry;
                entryIds: string[];
                date?: string;
                memo?: string;
                rate?: number;
            }
        >();
        const fallback: FxConversionRecord[] = [];

        entries.forEach((entry) => {
            const groupId = entry.fxConversionGroupId;
            if (!groupId) {
                fallback.push(buildRecordFromSingle(entry));
                return;
            }
            const bucket =
                grouped.get(groupId) ??
                {
                    entryIds: [],
                };
            bucket.entryIds.push(entry.id);
            bucket.date = bucket.date ?? entry.date;
            bucket.memo = bucket.memo ?? entry.memo;
            bucket.rate = bucket.rate ?? entry.fxRateApplied;

            if (entry.fxConversionSide === 'source') {
                bucket.source = entry;
            } else if (entry.fxConversionSide === 'target') {
                bucket.target = entry;
            } else if (!bucket.source) {
                bucket.source = entry;
            } else if (!bucket.target) {
                bucket.target = entry;
            }
            grouped.set(groupId, bucket);
        });

        const result: FxConversionRecord[] = [];
        grouped.forEach((bucket, groupId) => {
            const { source, target } = bucket;
            if (source && target) {
                const sourceCurrency =
                    source.baseCurrency ??
                    (source.type === 'expense'
                        ? ('usd' as EntryCurrency)
                        : ('krw' as EntryCurrency));
                const targetCurrency =
                    target.baseCurrency ??
                    (target.type === 'income'
                        ? ('krw' as EntryCurrency)
                        : ('usd' as EntryCurrency));
                const sourceAmount = resolveAmount(source);
                const targetAmount = resolveAmount(target);
                const derivedRate =
                    bucket.rate ??
                    source.fxRateApplied ??
                    target.fxRateApplied ??
                    (sourceCurrency === 'usd' && sourceAmount && targetAmount
                        ? targetAmount / sourceAmount
                        : undefined);
                result.push({
                    id: groupId,
                    date: bucket.date ?? source.date ?? target.date,
                    sourceCurrency,
                    sourceAmount,
                    targetCurrency,
                    targetAmount,
                    rate: derivedRate,
                    memo: bucket.memo,
                    entryIds: bucket.entryIds,
                });
            } else {
                const single = source ?? target;
                if (single) {
                    fallback.push(buildRecordFromSingle(single));
                }
            }
        });

        return [...result, ...fallback].sort((a, b) => b.date.localeCompare(a.date));
    }, [entries]);

    if (records.length === 0) {
        return (
            <div
                style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 13,
                    opacity: 0.7,
                    padding: 24,
                }}
            >
                환전 기록이 없습니다.
            </div>
        );
    }

    return (
        <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 12 }}>환전 내역</div>
            <div
                style={{
                    flex: 1,
                    overflowY: 'auto',
                    borderRadius: 8,
                    border: '1px solid rgba(148,163,184,0.15)',
                }}
            >
                <table
                    style={{
                        width: '100%',
                        borderCollapse: 'collapse',
                        fontSize: 13,
                    }}
                >
                    <thead>
                        <tr style={{ background: 'rgba(30,41,59,0.8)' }}>
                            <th style={{ padding: '8px 10px', textAlign: 'left' }}>날짜</th>
                            <th style={{ padding: '8px 10px', textAlign: 'left' }}>방향</th>
                            <th style={{ padding: '8px 10px', textAlign: 'right' }}>출금</th>
                            <th style={{ padding: '8px 10px', textAlign: 'right' }}>입금</th>
                            <th style={{ padding: '8px 10px', textAlign: 'right' }}>적용 환율</th>
                            <th style={{ padding: '8px 10px', textAlign: 'left' }}>메모</th>
                            <th style={{ padding: '8px 10px', textAlign: 'center', width: 80 }}>
                                삭제
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {records.map((record) => {
                            const directionLabel =
                                record.sourceCurrency && record.targetCurrency
                                    ? `${record.sourceCurrency.toUpperCase()} → ${record.targetCurrency.toUpperCase()}`
                                    : record.sourceCurrency
                                    ? `${record.sourceCurrency.toUpperCase()} 출금`
                                    : '-';
                            return (
                                <tr
                                    key={record.id}
                                    style={{
                                        borderBottom: '1px solid rgba(148,163,184,0.1)',
                                        background: 'rgba(15,23,42,0.3)',
                                    }}
                                >
                                    <td style={{ padding: '8px 10px' }}>{record.date}</td>
                                    <td style={{ padding: '8px 10px' }}>{directionLabel}</td>
                                    <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                                        {record.sourceCurrency === 'usd'
                                            ? formatUSD(record.sourceAmount)
                                            : formatKRW(record.sourceAmount)}
                                    </td>
                                    <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                                        {record.targetCurrency === 'usd'
                                            ? formatUSD(record.targetAmount)
                                            : formatKRW(record.targetAmount)}
                                    </td>
                                    <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                                        {record.rate
                                            ? `${record.rate.toLocaleString('ko-KR')} KRW`
                                            : '-'}
                                    </td>
                                    <td style={{ padding: '8px 10px' }}>
                                        {record.memo ?? '-'}
                                        {record.incomplete && (
                                            <div style={{ fontSize: 11, color: '#fbbf24', marginTop: 4 }}>
                                                짝이 맞지 않는 환전 기록입니다.
                                            </div>
                                        )}
                                    </td>
                                    <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                                        <button
                                            type='button'
                                            onClick={() => onDelete(record.entryIds)}
                                            style={{
                                                border: '1px solid #b91c1c',
                                                borderRadius: 8,
                                                padding: '4px 10px',
                                                background: 'rgba(185,28,28,0.2)',
                                                color: '#fca5a5',
                                                cursor: 'pointer',
                                                fontSize: 12,
                                            }}
                                        >
                                            삭제
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default FxConversionTable;
