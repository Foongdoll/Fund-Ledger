import React, { useEffect, useMemo, useState } from 'react';
import { AccountHoldings, FxRate } from '../types';

interface InsightsPanelProps {
    fxRates: FxRate[];
    baseUSD: number;
    baseKRW: number;
    cashUSD: number;
    cashKRW: number;
    investedUSD: number;
    investedKRW: number;
    accounts: AccountHoldings[];
    onBaseUSDChange: (value: number) => Promise<boolean>;
    onBaseKRWChange: (value: number) => Promise<boolean>;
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

const inputStyle: React.CSSProperties = {
    width: '100%',
    borderRadius: 8,
    border: '1px solid #1f2937',
    background: 'rgba(15,23,42,0.6)',
    color: '#e5e7eb',
    padding: '6px 10px',
    outline: 'none',
    fontSize: 13,
};

const buttonStyle: React.CSSProperties = {
    borderRadius: 8,
    border: '1px solid #1f2937',
    background: '#2563eb',
    color: '#e5e7eb',
    padding: '6px 12px',
    cursor: 'pointer',
    fontSize: 12,
    fontWeight: 600,
};

const summaryCardStyle: React.CSSProperties = {
    borderRadius: 10,
    padding: 12,
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
};

const InsightsPanel: React.FC<InsightsPanelProps> = ({
    fxRates,
    baseUSD,
    baseKRW,
    cashUSD,
    cashKRW,
    investedUSD,
    investedKRW,
    accounts,
    onBaseUSDChange,
    onBaseKRWChange,
}) => {
    const [baseUSDInput, setBaseUSDInput] = useState<string>(String(baseUSD));
    const [baseKRWInput, setBaseKRWInput] = useState<string>(String(baseKRW));

    useEffect(() => {
        setBaseUSDInput(String(baseUSD));
    }, [baseUSD]);

    useEffect(() => {
        setBaseKRWInput(String(baseKRW));
    }, [baseKRW]);

    const recentRates = fxRates;

    const parseInput = (value: string) => {
        const cleaned = value.replace(/,/g, '').trim();
        if (cleaned === '') {
            return 0;
        }
        const parsed = Number(cleaned);
        if (!Number.isFinite(parsed)) {
            return null;
        }
        return parsed;
    };

    const handleSaveBaseUSD = async () => {
        const parsed = parseInput(baseUSDInput);
        if (parsed === null) {
            setBaseUSDInput(String(baseUSD));
            return;
        }
        const ok = await onBaseUSDChange(parsed);
        if (!ok) {
            setBaseUSDInput(String(baseUSD));
        } else {
            setBaseUSDInput(String(parsed));
        }
    };

    const handleSaveBaseKRW = async () => {
        const parsed = parseInput(baseKRWInput);
        if (parsed === null) {
            setBaseKRWInput(String(baseKRW));
            return;
        }
        const ok = await onBaseKRWChange(parsed);
        if (!ok) {
            setBaseKRWInput(String(baseKRW));
        } else {
            setBaseKRWInput(String(parsed));
        }
    };

    const accountRows = useMemo(() => accounts, [accounts]);

    const formatUSDCell = (value: number) =>
        Math.abs(value) < 0.01 ? '—' : formatterUSD.format(value);
    const formatKRWCell = (value: number) =>
        Math.abs(value) < 1 ? '—' : formatterKRW.format(value);

    const usdColor = (value: number) =>
        value < 0 ? '#f87171' : value > 0 ? '#34d399' : '#cbd5f5';
    const krwColor = (value: number) =>
        value < 0 ? '#f97316' : value > 0 ? '#38bdf8' : '#cbd5f5';

    return (
        <div>
            <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 12 }}>운영 현황</div>

            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: 12,
                    marginBottom: 16,
                }}
            >
                <div
                    style={{
                        ...summaryCardStyle,
                        border: '1px solid rgba(34,197,94,0.4)',
                        background: 'rgba(22,101,52,0.25)',
                    }}
                >
                    <div style={{ fontSize: 13, opacity: 0.75 }}>기본 보유 달러</div>
                    <div style={{ display: 'flex', gap: 8 }}>
                        <input
                            value={baseUSDInput}
                            onChange={(event) => setBaseUSDInput(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key === 'Enter') {
                                    event.preventDefault();
                                    handleSaveBaseUSD();
                                }
                            }}
                            style={inputStyle}
                        />
                        <button type="button" onClick={handleSaveBaseUSD} style={buttonStyle}>
                            저장
                        </button>
                    </div>
                    <div style={{ fontSize: 13, opacity: 0.75 }}>현금 잔액 (USD)</div>
                    <div style={{ fontWeight: 600 }}>{formatterUSD.format(cashUSD)}</div>
                </div>
                <div
                    style={{
                        ...summaryCardStyle,
                        border: '1px solid rgba(96,165,250,0.4)',
                        background: 'rgba(30,64,175,0.25)',
                    }}
                >
                    <div style={{ fontSize: 13, opacity: 0.75 }}>기본 보유 원화</div>
                    <div style={{ display: 'flex', gap: 8 }}>
                        <input
                            value={baseKRWInput}
                            onChange={(event) => setBaseKRWInput(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key === 'Enter') {
                                    event.preventDefault();
                                    handleSaveBaseKRW();
                                }
                            }}
                            style={inputStyle}
                        />
                        <button type="button" onClick={handleSaveBaseKRW} style={buttonStyle}>
                            저장
                        </button>
                    </div>
                    <div style={{ fontSize: 13, opacity: 0.75 }}>현금 잔액 (KRW)</div>
                    <div style={{ fontWeight: 600 }}>{formatterKRW.format(cashKRW)}</div>
                </div>
            </div>

            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: 12,
                    marginBottom: 16,
                }}
            >
                <div
                    style={{
                        ...summaryCardStyle,
                        border: '1px solid rgba(94,234,212,0.4)',
                        background: 'rgba(13,148,136,0.25)',
                    }}
                >
                    <div style={{ fontSize: 13, opacity: 0.75 }}>투자 운용 중 (USD)</div>
                    <div style={{ fontWeight: 600 }}>{formatterUSD.format(investedUSD)}</div>
                </div>
                <div
                    style={{
                        ...summaryCardStyle,
                        border: '1px solid rgba(251,191,36,0.4)',
                        background: 'rgba(202,138,4,0.25)',
                    }}
                >
                    <div style={{ fontSize: 13, opacity: 0.75 }}>투자 운용 중 (KRW)</div>
                    <div style={{ fontWeight: 600 }}>{formatterKRW.format(investedKRW)}</div>
                </div>
            </div>

            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 8 }}>계좌별 현금 흐름</div>
            <div
                style={{
                    maxHeight: 180,
                    overflowY: 'auto',
                    borderRadius: 10,
                    border: '1px solid rgba(148,163,184,0.2)',
                    background: 'rgba(15,23,42,0.4)',
                    marginBottom: 16,
                }}
            >
                {accountRows.length === 0 ? (
                    <div style={{ padding: 12, fontSize: 13, opacity: 0.7 }}>
                        집계된 계좌 잔고가 없습니다.
                    </div>
                ) : (
                    accountRows.map((row) => (
                        <div
                            key={row.account}
                            style={{
                                display: 'grid',
                                gridTemplateColumns: '1fr 1fr 1fr',
                                gap: 8,
                                padding: '10px 12px',
                                fontSize: 13,
                                borderBottom: '1px solid rgba(148,163,184,0.12)',
                                alignItems: 'center',
                            }}
                        >
                            <span style={{ fontWeight: 600 }}>{row.account}</span>
                            <span style={{ color: usdColor(row.usd), fontWeight: 500, textAlign: 'right' }}>
                                {formatUSDCell(row.usd)}
                            </span>
                            <span style={{ color: krwColor(row.krw), fontWeight: 500, textAlign: 'right' }}>
                                {formatKRWCell(row.krw)}
                            </span>
                        </div>
                    ))
                )}
            </div>

            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 8 }}>저장된 환율 (최신순)</div>
            <div
                style={{
                    maxHeight: 180,
                    overflowY: 'auto',
                    borderRadius: 10,
                    border: '1px solid rgba(148,163,184,0.2)',
                    background: 'rgba(15,23,42,0.4)',
                }}
            >
                {recentRates.length === 0 ? (
                    <div style={{ padding: 12, fontSize: 13, opacity: 0.7 }}>
                        저장된 환율이 없습니다.
                    </div>
                ) : (
                    recentRates.map((rate) => (
                        <div
                            key={rate.date}
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                padding: '10px 12px',
                                fontSize: 13,
                                borderBottom: '1px solid rgba(148,163,184,0.12)',
                            }}
                        >
                            <span style={{ color: '#93c5fd' }}>{rate.date}</span>
                            <span style={{ fontWeight: 600 }}>
                                {rate.usdkrw.toLocaleString('ko-KR')} KRW
                            </span>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default InsightsPanel;
