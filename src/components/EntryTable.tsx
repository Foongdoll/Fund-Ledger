import React from 'react';
import { EvaluatedEntry } from '../types';

export type SortKey = 'date' | 'usd' | 'krw';
export type SortOrder = 'asc' | 'desc';

interface EntryTableProps {
    data: EvaluatedEntry[];
    sortKey: SortKey;
    sortOrder: SortOrder;
    onSortChange: (key: SortKey) => void;
    onDeleteEntry: (id: string) => void;
}

const headerButtonStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    cursor: 'pointer',
};

const formatUSD = (value: number) =>
    new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 2,
    }).format(value);

const formatKRW = (value: number) =>
    new Intl.NumberFormat('ko-KR', {
        style: 'currency',
        currency: 'KRW',
        maximumFractionDigits: 0,
    }).format(value);

const EntryTable: React.FC<EntryTableProps> = ({
    data,
    sortKey,
    sortOrder,
    onSortChange,
    onDeleteEntry,
}) => {
    const arrow = sortOrder === 'asc' ? '▲' : '▼';

    return (
        <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 12 }}>거래 내역</div>
            <div
                style={{
                    overflowY: 'auto',
                    flex: 1,
                    scrollbarWidth: 'thin' as any,
                    scrollbarColor: 'rgba(148,163,184,0.6) rgba(15,23,42,0.5)',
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
                            <th
                                style={{ padding: '8px 10px', textAlign: 'left' }}
                                onClick={() => onSortChange('date')}
                            >
                                <div style={headerButtonStyle}>
                                    날짜
                                    {sortKey === 'date' && <span>{arrow}</span>}
                                </div>
                            </th>
                            <th style={{ padding: '8px 10px', textAlign: 'left' }}>유형</th>
                            <th
                                style={{ padding: '8px 10px', textAlign: 'right' }}
                                onClick={() => onSortChange('usd')}
                            >
                                <div style={{ ...headerButtonStyle, justifyContent: 'flex-end' }}>
                                    USD
                                    {sortKey === 'usd' && <span style={{ marginLeft: 6 }}>{arrow}</span>}
                                </div>
                            </th>
                            <th
                                style={{ padding: '8px 10px', textAlign: 'right' }}
                                onClick={() => onSortChange('krw')}
                            >
                                <div style={{ ...headerButtonStyle, justifyContent: 'flex-end' }}>
                                    KRW(평가/입력)
                                    {sortKey === 'krw' && <span style={{ marginLeft: 6 }}>{arrow}</span>}
                                </div>
                            </th>
                            <th style={{ padding: '8px 10px', textAlign: 'right' }}>수수료 USD</th>
                            <th style={{ padding: '8px 10px', textAlign: 'left' }}>계좌</th>
                            <th style={{ padding: '8px 10px', textAlign: 'left' }}>태그</th>
                            <th style={{ padding: '8px 10px', textAlign: 'left' }}>메모</th>
                            <th style={{ padding: '8px 10px' }}>삭제</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.length === 0 ? (
                            <tr>
                                <td colSpan={9} style={{ padding: '18px 10px', textAlign: 'center' }}>
                                    표시할 거래가 없습니다.
                                </td>
                            </tr>
                        ) : (
                            data.map((item) => (
                                <tr
                                    key={item.entry.id}
                                    style={{
                                        borderBottom: '1px solid rgba(148,163,184,0.1)',
                                        background: 'rgba(15,23,42,0.3)',
                                    }}
                                >
                                    <td style={{ padding: '8px 10px' }}>{item.entry.date}</td>
                                    <td style={{ padding: '8px 10px' }}>
                                        {item.entry.type === 'income' ? '이익' : '손실'}
                                    </td>
                                    <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                                        {formatUSD(item.entry.amountUSD)}
                                    </td>
                                    <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                                        {formatKRW(item.evaluatedKRW)}
                                        {item.entry.amountKRW === undefined && item.fxRate > 0 && (
                                            <div style={{ fontSize: 11, opacity: 0.6 }}>
                                                @ {item.fxRate.toFixed(2)}
                                            </div>
                                        )}
                                        {item.missingFx && (
                                            <div style={{ fontSize: 11, color: '#f87171' }}>환율 없음</div>
                                        )}
                                    </td>
                                    <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                                        {formatUSD(item.feeUSD)}
                                    </td>
                                    <td style={{ padding: '8px 10px' }}>
                                        {item.entry.account ?? '-'}
                                    </td>
                                    <td style={{ padding: '8px 10px' }}>
                                        {item.entry.tags && item.entry.tags.length > 0
                                            ? item.entry.tags.join(', ')
                                            : '-'}
                                    </td>
                                    <td style={{ padding: '8px 10px' }}>
                                        {item.entry.memo ?? '-'}
                                    </td>
                                    <td style={{ padding: '8px 10px' }}>
                                        <button
                                            type="button"
                                            onClick={() => onDeleteEntry(item.entry.id)}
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
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default EntryTable;
